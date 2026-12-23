// Emails visitors' suggestions to the owner. The newsletter itself lives on Substack.
import { type Listing, KIND_NAME, dateText } from "./listings.ts";
import { SITE_NAME } from "./site.ts";

const API = process.env.RESEND_API_URL || "https://api.resend.com"; // only tests change this
export function cleanEmail(v: unknown) {
  const e = typeof v === "string" ? v.trim().toLowerCase() : "";
  return e.length <= 254 && /^[^\s@<>"',;:\\/?#%]+@[^\s@<>"',;:\\/?#%]+\.[a-z0-9-]{2,}$/.test(e) ? e : null;
}

export const html = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Without MAIL_FROM this uses Resend's shared address, which can only reach the Resend account's own inbox. That is all it needs to do.
/** A visitor's suggestion goes straight to the owner. Their address stays in Vercel, because this repository is public. */
export const ownerReady = () => !!process.env.RESEND_API_KEY && !!cleanEmail(process.env.OWNER_EMAIL);
export async function sendSuggestion(l: Listing) {
  const rows: [string, string][] = [["Name", l.name], ["Link", l.url], ["Type", KIND_NAME[l.type]], ["Deadline", dateText(l)], ["Note", l.note || "None"]];
  const res = await fetch(`${API}/emails`, {
    method: "POST", signal: AbortSignal.timeout(20_000),
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
    from: process.env.MAIL_FROM || `${SITE_NAME} <onboarding@resend.dev>`, to: [cleanEmail(process.env.OWNER_EMAIL)], subject: `Suggested: ${l.name}`,
    html: `<p>Someone suggested this on the site:</p>${rows.map(([k, v]) => `<p style="margin:0 0 8px"><b>${k}:</b> ${k === "Link" ? `<a href="${html(v)}" style="color:#0000cc">${html(v)}</a>` : html(v)}</p>`).join("")}<p>It isn't on the site yet. Check the link first; to list it, add it to your sheet and refresh the site.</p>`,
    text: `Someone suggested this on the site:\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nIt isn't on the site yet. Check the link first; to list it, add it to your sheet and refresh the site.`,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
}
