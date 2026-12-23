// The checklist on GitHub: writing it, and reading back what was ticked.
import { type Listing, type Rates, KIND_NAME, cleanListing, dateText, isBig, placeText, prizeText, topicName } from "./listings.ts";

export const LABEL = "to-review";
const pack = (l: Listing) => Buffer.from(JSON.stringify(l)).toString("base64");
/** Text from other websites must not be able to add ticks, links, images or mentions of its own. */
const plain = (s: string) => s.replace(/[\\`*_{}[\]()#|~!<>]/g, "\\$&").replace(/@/g, "@\u200b").replace(/https?:\/\//gi, "");

function item(l: Listing, r: Rates) {
  const facts = [KIND_NAME[l.type], l.topics.map(topicName).join(", ") || "topic not listed", prizeText(l.prize, r), dateText(l), placeText(l), l.region === "india" ? "India focused" : l.region === "world" ? "open worldwide" : "entry rules unclear"].filter(Boolean).map(plain).join(" · ");
  return [
    `- [ ] **${plain(l.name)}**${l.host ? ` by ${plain(l.host)}` : ""}`,
    `  ${facts}`,
    ...(l.note ? [`  ${plain(l.note)}`] : []),
    `  <${l.url.replace(/[<>\s]/g, "")}>`,
    ...(isBig(l, r) ? ["  - [ ] Also email everyone who asked for big alerts"] : []),
    `  <!-- item:${pack(l)} -->`,
  ].join("\n");
}
export function reviewBody(finds: Listing[], r: Rates, intro: string) {
  return [
    intro, "",
    "**How to use this:** tick the ones you want, then press **Close issue**. The ticked ones go on the site within a few minutes, and the rest won't be suggested again.", "",
    "- [ ] **Add everything below**", "", ...finds.map((l) => item(l, r) + "\n"),
  ].join("\n");
}
/** GitHub allows 65,536 characters in one issue, so long lists are split. */
export function split(finds: Listing[], r: Rates) {
  const out: Listing[][] = [[]];
  let size = 0;
  for (const l of finds) {
    const n = item(l, r).length + 2;
    if (size + n > 55_000) { out.push([]); size = 0; }
    out.at(-1)!.push(l); size += n;
  }
  return out;
}
export function readReview(body: string, today: string) {
  const text = body.replace(/\r\n/g, "\n");
  const all = /^- \[[xX]\] \*\*Add everything below\*\*/m.test(text);
  const yes: { listing: Listing; alert: boolean }[] = [], no: Listing[] = [];
  let expired = 0;
  // Each item starts at a top-level tick box and ends at its own hidden note.
  for (const part of text.split(/^(?=- \[[ xX]\] )/m)) {
    const note = part.match(/<!-- item:([A-Za-z0-9+/=]+) -->/);
    if (!note) continue;
    let raw: unknown;
    try { raw = JSON.parse(Buffer.from(note[1], "base64").toString()); } catch { continue; }
    const listing = cleanListing(raw, today);
    if (!listing) { expired++; continue; }
    if (all || /^- \[[xX]\] /.test(part)) yes.push({ listing, alert: /^ +- \[[xX]\] Also email/m.test(part) });
    else no.push(listing);
  }
  return { yes, no, expired };
}
export function itemsIn(body: string, today: string) {
  const { yes, no } = readReview(body, today);
  return [...yes.map((y) => y.listing), ...no];
}
