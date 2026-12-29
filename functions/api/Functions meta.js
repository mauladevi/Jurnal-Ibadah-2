import { json, getStartDate, todayJakarta } from "../_lib.js";
export async function onRequestGet({ env }) {
  const rows = await env.DB.prepare("SELECT day, prompt FROM prompts").all();
  const prompts = Object.fromEntries((rows.results || []).map((r) => [r.day, r.prompt]));
  return json({ today: todayJakarta(), startDate: await getStartDate(env.DB), prompts });
}
