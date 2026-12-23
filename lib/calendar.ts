import { type Listing, type Picks, type Rates, KIND_NAME, addDays, picksText, picksToQuery, prizeText, siteName } from "./listings.ts";
import { SITE_HOST, SITE_NAME } from "./site.ts";

const compact = (d: string) => d.replaceAll("-", "");
const details = (l: Listing, r: Rates) =>
  [`${KIND_NAME[l.type]} on ${siteName(l.url)}`, `Prize: ${prizeText(l.prize, r)}`, l.note, l.results && `Results: ${l.results}`, "", l.url].filter((x) => x !== undefined && x !== null).join("\n");

/** Opens Google Calendar with one deadline filled in. */
export function googleLink(l: Listing, r: Rates) {
  if (!l.deadline) return null;
  const q = new URLSearchParams({ action: "TEMPLATE", text: `Deadline: ${l.name}`, dates: `${compact(l.deadline)}/${compact(addDays(l.deadline, 1))}`, details: details(l, r) });
  return `https://calendar.google.com/calendar/render?${q}`;
}
export function feedLinks(p: Picks) {
  const q = picksToQuery(p);
  const feed = `webcal://${SITE_HOST}/calendar.ics${q ? `?${q}` : ""}`;
  return { feed, google: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(feed)}` };
}
export const calendarName = (p: Picks) => SITE_NAME + (picksText(p) ? `: ${picksText(p)}` : "");

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
/** Calendar files may not have lines over 75 bytes, so long ones are folded. */
function fold(s: string) {
  const out: string[] = [];
  let cur = "", size = 0;
  for (const ch of s) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 74) { out.push(cur); cur = " "; size = 1; }
    cur += ch; size += n;
  }
  return [...out, cur].join("\r\n");
}
export function calendarFile(list: Listing[], name: string, r: Rates, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${SITE_HOST}//EN`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${esc(name)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H"];
  for (const l of list) {
    if (!l.deadline) continue;
    lines.push("BEGIN:VEVENT", `UID:${l.id}@${SITE_HOST}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${compact(l.deadline)}`, `DTEND;VALUE=DATE:${compact(addDays(l.deadline, 1))}`, `SUMMARY:${esc(`Deadline: ${l.name}`)}`, `DESCRIPTION:${esc(details(l, r))}`, `URL:${l.url}`, "TRANSP:TRANSPARENT", "END:VEVENT");
  }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
