// The mailing list. Addresses live only in Resend, never in this repository.
import { createHmac, timingSafeEqual } from "node:crypto";
import { type Listing, type Rates, KIND_NAME, dateText, leftText, placeText, prizeText } from "./listings.ts";
import { SITE_HOST, SITE_NAME, SITE_URL } from "./site.ts";

export const LISTS = { weekly: "Find Hackathons: weekly email", big: "Find Hackathons: big alerts" } as const;
export type ListName = keyof typeof LISTS;
const API = process.env.RESEND_API_URL || "https://api.resend.com"; // only tests change this
const FROM = () => process.env.MAIL_FROM || `${SITE_NAME} <hello@${SITE_HOST}>`;
export const mailReady = () => !!process.env.RESEND_API_KEY;

class MailError extends Error {
  status: number;
  constructor(status: number, text: string) { super(`Resend ${status}: ${text.slice(0, 300)}`); this.status = status; }
}
async function call(method: string, path: string, body?: unknown, extra: RequestInit = {}) {
  for (let tries = 0; ; tries++) {
    const res = await fetch(API + path, { ...extra, method, headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20_000) });
    if (res.status === 429 && tries < 3) { await new Promise((r) => setTimeout(r, 1200)); continue; }
    if (!res.ok) throw new MailError(res.status, await res.text());
    return res.json();
  }
}

/* Confirm links carry a signed note, so nothing has to be stored before someone confirms */
type Ask = { email: string; weekly: boolean; big: boolean; until: number };
const sign = (s: string) => createHmac("sha256", `confirm:${process.env.RESEND_API_KEY}`).update(s).digest("base64url");
export function makeToken(email: string, weekly: boolean, big: boolean, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ email, weekly, big, until: now + 7 * 864e5 } satisfies Ask)).toString("base64url");
  return `${body}.${sign(body)}`;
}
export function readToken(token: string, now = Date.now()): Ask | null {
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const a = Buffer.from(mac), b = Buffer.from(sign(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const ask = JSON.parse(Buffer.from(body, "base64url").toString()) as Ask;
  return ask.until > now ? ask : null;
}
export function cleanEmail(v: unknown) {
  const e = typeof v === "string" ? v.trim().toLowerCase() : "";
  return e.length <= 254 && /^[^\s@<>"',;:\\/?#%]+@[^\s@<>"',;:\\/?#%]+\.[a-z0-9-]{2,}$/.test(e) ? e : null;
}

/* Lists */
async function listId(name: ListName, make = false): Promise<string | null> {
  const found = (await call("GET", "/segments?limit=100")).data.find((s: { name: string }) => s.name === LISTS[name]);
  return found?.id ?? (make ? (await call("POST", "/segments", { name: LISTS[name] })).id : null);
}
export async function joinLists(ask: { email: string; weekly: boolean; big: boolean }) {
  const ids: string[] = [];
  for (const n of ["weekly", "big"] as const) if (ask[n]) ids.push((await listId(n, true))!);
  const person = encodeURIComponent(ask.email);
  try {
    await call("PATCH", `/contacts/${person}`, { unsubscribed: false }); // someone coming back
  } catch (e) {
    if (!(e instanceof MailError) || e.status !== 404) throw e;
    await call("POST", "/contacts", { email: ask.email, unsubscribed: false });
  }
  for (const id of ids) await call("POST", `/contacts/${person}/segments/${id}`);
}
async function people(id: string) {
  const out = new Set<string>();
  for (let after = "", page = 0; page < 200; page++) {
    const r = await call("GET", `/segments/${id}/contacts?limit=100${after ? `&after=${after}` : ""}`);
    for (const c of r.data) if (!c.unsubscribed) out.add(c.email);
    if (!r.has_more || !r.data.length) break;
    after = r.data.at(-1).id;
  }
  return out;
}
export async function countPeople() {
  const all = new Set<string>();
  for (const n of ["weekly", "big"] as const) {
    const id = await listId(n);
    if (id) for (const e of await people(id)) all.add(e);
  }
  return all.size;
}

/* Emails */
export const html = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const page = (inside: string, foot: string) =>
  `<div style="max-width:600px;margin:0 auto;padding:20px;font:17px/1.45 'Times New Roman',Times,serif;color:#000"><div style="font-size:32px;font-weight:700;color:#990000;border-bottom:2px solid #990000;padding-bottom:8px;margin-bottom:16px">${SITE_NAME}</div>${inside}<p style="margin-top:28px;border-top:1px solid #ccc;padding-top:10px;font-size:14px;color:#555">${foot}</p></div>`;
const STOP = "{{{RESEND_UNSUBSCRIBE_URL}}}"; // Resend swaps in each person's own link
const rowHtml = (l: Listing, r: Rates, today: string) =>
  `<p style="margin:0 0 16px"><a href="${html(l.url)}" style="color:#0000cc;font-weight:700;font-size:18px">${html(l.name)}</a><br>${KIND_NAME[l.type]} &middot; ${html(prizeText(l.prize, r))} &middot; <b style="color:#990000">${html([dateText(l), leftText(l, today)].filter(Boolean).join(", "))}</b><br>${html(l.note)}${placeText(l) ? `<br><span style="color:#006600;font-size:15px">${html(placeText(l))}</span>` : ""}</p>`;
const rowText = (l: Listing, r: Rates, today: string) => `${l.name}\n${KIND_NAME[l.type]}, ${prizeText(l.prize, r)}, ${[dateText(l), leftText(l, today)].filter(Boolean).join(", ")}\n${l.url}\n`;

export async function sendConfirm(email: string, weekly: boolean, big: boolean) {
  const link = `${SITE_URL}/confirm?t=${makeToken(email, weekly, big)}`;
  const what = [weekly && "a Monday email with what's new and what's closing", big && "an alert when a big hackathon comes up"].filter(Boolean).join(", and ");
  await call("POST", "/emails", {
    from: FROM(), to: [email], subject: `Confirm your ${SITE_NAME} emails`,
    html: page(`<p>You asked for ${what}.</p><p style="margin:22px 0"><a href="${link}" style="background:#990000;color:#fff;padding:12px 20px;font-weight:700;text-decoration:none">Confirm</a></p><p>The link works for 7 days.</p>`, "Didn't ask for this? Ignore it and you won't hear from us again."),
    text: `You asked for ${what}.\n\nConfirm here (works for 7 days):\n${link}\n\nDidn't ask for this? Ignore it and you won't hear from us again.`,
  });
}
/** A visitor's suggestion goes straight to the owner. Their address stays in Vercel, because this repository is public. */
export const ownerReady = () => mailReady() && !!cleanEmail(process.env.OWNER_EMAIL);
export async function sendSuggestion(l: Listing) {
  const rows: [string, string][] = [["Name", l.name], ["Link", l.url], ["Type", KIND_NAME[l.type]], ["Deadline", dateText(l)], ["Note", l.note || "None"]];
  await call("POST", "/emails", {
    from: FROM(), to: [cleanEmail(process.env.OWNER_EMAIL)], subject: `Suggested: ${l.name}`,
    html: page(`<p>Someone suggested this on the site:</p>${rows.map(([k, v]) => `<p style="margin:0 0 8px"><b>${k}:</b> ${k === "Link" ? `<a href="${html(v)}" style="color:#0000cc">${html(v)}</a>` : html(v)}</p>`).join("")}`, "It isn't on the site yet. Check the link first; to list it, add it to your sheet and refresh the site."),
    text: `Someone suggested this on the site:\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nIt isn't on the site yet. Check the link first; to list it, add it to your sheet and refresh the site.`,
  });
}
export function weeklyEmail(fresh: Listing[], closing: Listing[], r: Rates, today: string) {
  const block = (title: string, l: Listing[]) => (l.length ? `<h2 style="font-size:21px;color:#990000;margin:22px 0 12px">${title}</h2>${l.map((x) => rowHtml(x, r, today)).join("")}` : "");
  const subject = fresh.length ? `${fresh.length} new this week${closing.length ? `, ${closing.length} closing soon` : ""}` : `${closing.length} closing soon`;
  return {
    subject,
    html: page(`${block("New this week", fresh.slice(0, 12))}${block("Closing in the next 10 days", closing.slice(0, 12))}<p><a href="${SITE_URL}" style="color:#0000cc">See the full list</a></p>`, `You signed up at ${SITE_HOST}. <a href="${STOP}" style="color:#555">Unsubscribe</a>`),
    text: [fresh.length && `NEW THIS WEEK\n\n${fresh.slice(0, 12).map((x) => rowText(x, r, today)).join("\n")}`, closing.length && `CLOSING IN THE NEXT 10 DAYS\n\n${closing.slice(0, 12).map((x) => rowText(x, r, today)).join("\n")}`, `Full list: ${SITE_URL}\nUnsubscribe: ${STOP}`].filter(Boolean).join("\n"),
  };
}
export function bigEmail(list: Listing[], r: Rates, today: string) {
  return {
    subject: list.length === 1 ? `Big one: ${list[0].name}` : `${list.length} big hackathons just opened`,
    html: page(list.map((x) => rowHtml(x, r, today)).join("") + `<p><a href="${SITE_URL}" style="color:#0000cc">See the full list</a></p>`, `You asked for big hackathon alerts at ${SITE_HOST}. <a href="${STOP}" style="color:#555">Unsubscribe</a>`),
    text: `${list.map((x) => rowText(x, r, today)).join("\n")}\nFull list: ${SITE_URL}\nUnsubscribe: ${STOP}`,
  };
}
/** Sends to one list. Returns how many people were on it; sends nothing to an empty list. */
export async function sendToList(name: ListName, mail: { subject: string; html: string; text: string }) {
  const id = await listId(name);
  const n = id ? (await people(id)).size : 0;
  if (n) await call("POST", "/broadcasts", { segment_id: id, from: FROM(), name: `${name}: ${mail.subject}`.slice(0, 100), ...mail, send: true });
  return n;
}
