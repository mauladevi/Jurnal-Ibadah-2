import { json, fail, requireAdmin } from "../../_lib.js";
export async function onRequestDelete({ request, env }) {
  const denied = requireAdmin(request, env); if (denied) return denied;
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isSafeInteger(id) || id < 1) return fail("ID siswa tidak valid.");
  const result = await env.DB.prepare("DELETE FROM students WHERE id=?").bind(id).run();
  if (!result.meta.changes) return fail("Siswa tidak ditemukan.", 404);
  return json({ ok: true });
}
