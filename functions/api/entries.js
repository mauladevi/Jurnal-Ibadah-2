import { json, fail, studentSession, validDay, getStartDate, todayJakarta } from "../_lib.js";

export async function onRequestGet(context) {
  const student = await studentSession(context);
  if (!student) return fail("Sesi siswa berakhir. Silakan masuk kembali.", 401);
  const rows = await context.env.DB.prepare("SELECT day, ibadah, writing, updated_at AS updatedAt FROM daily_entries WHERE student_id=? ORDER BY day").bind(student.id).all();
  return json((rows.results || []).map(r => ({ ...r, ibadah: safeJson(r.ibadah) })));
}

export async function onRequestPut(context) {
  const student = await studentSession(context);
  if (!student) return fail("Sesi siswa berakhir. Silakan masuk kembali.", 401);
  const body = await context.request.json().catch(() => null);
  if (!validDay(body?.day)) return fail("Tanggal jurnal tidak valid.");
  const [startDate, today] = await Promise.all([getStartDate(context.env.DB), Promise.resolve(todayJakarta())]);
  if (body.day < startDate || body.day > today) return fail("Tanggal jurnal berada di luar periode pengisian.", 403);
  const db = context.env.DB;
  const old = await db.prepare("SELECT ibadah, writing FROM daily_entries WHERE student_id=? AND day=?").bind(student.id, body.day).first();
  let ibadah = old ? safeJson(old.ibadah) : {};
  let writing = old?.writing || "";
  if (body.ibadah !== undefined) {
    if (!body.ibadah || typeof body.ibadah !== "object" || Array.isArray(body.ibadah)) return fail("Format ibadah tidak valid.");
    const allowed = new Set(["subuh", "dzuhur", "ashar", "maghrib", "isya", "dhuha", "tadarus", "dzikir", "berbakti"]);
    ibadah = Object.fromEntries(Object.entries(body.ibadah).filter(([k, v]) => allowed.has(k) && v === true));
  }
  if (body.writing !== undefined) {
    if (typeof body.writing !== "string" || body.writing.length > 20000) return fail("Tulisan maksimal 20.000 karakter.");
    writing = body.writing;
  }
  await db.prepare(`INSERT INTO daily_entries(student_id, day, ibadah, writing, updated_at)
    VALUES(?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    ON CONFLICT(student_id, day) DO UPDATE SET ibadah=excluded.ibadah, writing=excluded.writing, updated_at=excluded.updated_at`)
    .bind(student.id, body.day, JSON.stringify(ibadah), writing).run();
  const row = await db.prepare("SELECT day, ibadah, writing, updated_at AS updatedAt FROM daily_entries WHERE student_id=? AND day=?").bind(student.id, body.day).first();
  return json({ ...row, ibadah: safeJson(row.ibadah) });
}

function safeJson(value) { try { return typeof value === "string" ? JSON.parse(value || "{}") : (value || {}); } catch { return {}; } }
