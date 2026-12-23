// A light brake on repeated form posts. It is per server, so for heavy abuse also add a Vercel Firewall rule.
const seen = new Map<string, number[]>();
export function tooMany(req: Request, what: string, max = 5, minutes = 10) {
  const who = `${what}:${req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown"}`;
  const since = Date.now() - minutes * 60_000;
  const times = (seen.get(who) ?? []).filter((t) => t > since);
  times.push(Date.now());
  if (seen.size > 5000) seen.clear();
  seen.set(who, times);
  return times.length > max;
}
export const reply = (message: string, status = 200) => Response.json({ ok: status < 400, message }, { status });
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > 10_000) return {};
  try { const v = JSON.parse(text); return v && typeof v === "object" ? v : {}; } catch { return {}; }
}
