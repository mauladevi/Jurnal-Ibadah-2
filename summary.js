import { json, requireAdmin, getStartDate, todayJakarta } from "../../_lib.js";
export async function onRequestGet({ request, env }) {
  const denied = requireAdmin(request, env); if (denied) return denied;
  const [students, entries] = await Promise.all([
    env.DB.prepare("SELECT id, name, created_at AS createdAt FROM students ORDER BY name COLLATE NOCASE").all(),
    env.DB.prepare("SELECT student_id AS studentId, day, ibadah, writing, updated_at AS updatedAt FROM daily_entries ORDER BY day").all(),
  ]);
  return json({ startDate: await getStartDate(env.DB), today: todayJakarta(), students: students.results || [], entries: (entries.results || []).map(r => ({ ...r, ibadah: parseJson(r.ibadah) })) });
}
function parseJson(v) { try { return typeof v === "string" ? JSON.parse(v || "{}") : (v || {}); } catch { return {}; } }
