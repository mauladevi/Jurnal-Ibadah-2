import { json, fail, requireAdmin, validDay } from "../../_lib.js";
export async function onRequestPut({ request, env }) {
  const denied = requireAdmin(request, env); if (denied) return denied;
  const body = await request.json().catch(() => null);
  if (!validDay(body?.startDate)) return fail("Tanggal mulai tidak valid.");
  await env.DB.prepare("INSERT INTO settings(key,value) VALUES('startDate',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(body.startDate).run();
  return json({ startDate: body.startDate });
}
