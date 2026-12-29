import { json, fail, requireAdmin, validDay } from "../../_lib.js";
export async function onRequestPut({ request, env }) {
  const denied = requireAdmin(request, env); if (denied) return denied;
  const body = await request.json().catch(() => null);
  if (!validDay(body?.day) || typeof body?.prompt !== "string" || body.prompt.length > 500) return fail("Tanggal atau topik tidak valid.");
  const prompt = body.prompt.trim();
  if (!prompt) await env.DB.prepare("DELETE FROM prompts WHERE day=?").bind(body.day).run();
  else await env.DB.prepare("INSERT INTO prompts(day,prompt) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET prompt=excluded.prompt").bind(body.day, prompt).run();
  return json({ ok: true });
}
