import { json, fail, sha256, setSessionCookie, clearSessionCookie, studentSession } from "../_lib.js";

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  if (!name || name.length > 60) return fail("Nama wajib diisi (maksimal 60 karakter).", 400);
  const nameKey = name.toLocaleLowerCase("id-ID");
  let student = await env.DB.prepare("SELECT id, name FROM students WHERE name_key=?").bind(nameKey).first();
  if (!student) {
    const result = await env.DB.prepare("INSERT INTO students(name, name_key) VALUES(?, ?)").bind(name, nameKey).run();
    student = { id: Number(result.meta.last_row_id), name };
  }
  await env.DB.prepare("DELETE FROM sessions WHERE expires_at<=?").bind(Math.floor(Date.now() / 1000)).run();
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const tokenHash = await sha256(token);
  const expires = Math.floor(Date.now() / 1000) + 30 * 86400;
  await env.DB.prepare("INSERT INTO sessions(token_hash, student_id, expires_at) VALUES(?, ?, ?)").bind(tokenHash, student.id, expires).run();
  return json(student, 200, { "set-cookie": setSessionCookie(token) });
}

export async function onRequestDelete({ request, env }) {
  const token = (request.headers.get("Cookie") || "").split(";").map(x => x.trim()).find(x => x.startsWith("jim_session="))?.slice("jim_session=".length) || "";
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(token)).run();
  return json({ ok: true }, 200, { "set-cookie": clearSessionCookie() });
}
