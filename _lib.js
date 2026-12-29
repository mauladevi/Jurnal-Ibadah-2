const COOKIE_NAME = "jim_session";
const SESSION_DAYS = 30;

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}

export function fail(message, status = 400) { return json({ error: message }, status); }

export async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function cookieValue(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return "";
}

export async function studentSession(context) {
  const token = cookieValue(context.request, COOKIE_NAME);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const row = await context.env.DB.prepare(
    "SELECT s.id, s.name FROM sessions x JOIN students s ON s.id=x.student_id WHERE x.token_hash=? AND x.expires_at>?"
  ).bind(tokenHash, Math.floor(Date.now() / 1000)).first();
  return row || null;
}

export function setSessionCookie(token) {
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`;
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export function adminOk(request, env) {
  const expected = env.ADMIN_PIN || "";
  const actual = request.headers.get("x-admin-pin") || "";
  if (expected.length < 12 || actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ actual.charCodeAt(i);
  return diff === 0;
}

export function requireAdmin(request, env) {
  return adminOk(request, env) ? null : fail("PIN admin tidak valid.", 401);
}

export function validDay(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function todayJakarta() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

export async function getStartDate(db) {
  const row = await db.prepare("SELECT value FROM settings WHERE key='startDate'").first();
  return row?.value || todayJakarta();
}
