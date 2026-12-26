import { LISTINGS, RATES } from "@/lib/data.ts";
import { KIND_NAME, dateText, isListSite, isOpen, matches, placeText, prizeText, runBy, showDay, sortListings, todayInIndia, type Listing } from "@/lib/listings.ts";
import { PAGES, pagePicks } from "@/lib/pages.ts";
import { ABOUT, NEWSLETTER, SITE_NAME, SITE_URL } from "@/lib/site.ts";

export const dynamic = "force-static";
export const revalidate = 3600;

/** The whole list as plain text, for AI tools. Format: https://llmstxt.org */
export function GET() {
  const today = todayInIndia();
  const open = sortListings(LISTINGS.filter((l) => isOpen(l, today)), "date", RATES);
  const row = (l: Listing) => {
    const name = l.name.replace(/[[\]]/g, "");
    const facts = [runBy(l), l.deadline ? `deadline ${dateText(l)}` : dateText(l), `prize: ${prizeText(l.prize, RATES)}`, placeText(l), l.region === "india" ? "India focused" : l.region === "world" ? "open worldwide" : "", l.audience === "pro" ? "open to working professionals" : ""].filter(Boolean).join("; ");
    return `- ${isListSite(l.url) ? name : `[${name}](${l.url})`}: ${facts}.${l.note ? ` ${l.note}` : ""}`;
  };
  const text = [
    `# ${SITE_NAME}`,
    `> ${ABOUT}`,
    `${open.length} open listings on ${showDay(today)}. Every new listing is checked by a person before it goes up. Student-only events are left out. Deadlines are in India time. Dates and rules can change, so check the official page.`,
    `## Pages\n\n- [Full list](${SITE_URL}/): everything, with filters\n${PAGES.map((p) => `- [${p.title}](${SITE_URL}/${p.slug}): ${p.about(open.filter((l) => matches(l, pagePicks(p))).length)}`).join("\n")}\n- [Newsletter](${NEWSLETTER}): new listings and what is closing soon`,
    ...(["hackathon", "ml", "grant"] as const).map((t) => `## Open now: ${KIND_NAME[t]}${t === "ml" ? " contests" : "s"}\n\n${open.filter((l) => l.type === t).map(row).join("\n")}`),
  ].join("\n\n");
  return new Response(text + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
