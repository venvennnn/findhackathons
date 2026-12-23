import { LISTINGS } from "@/lib/data.ts";
import { cleanListing, isDay, isBlocked, isListSite, cleanUrl, nameKey, newOnly, todayInIndia, urlKey } from "@/lib/listings.ts";
import { ownerReady, sendSuggestion } from "@/lib/mail.ts";
import { readJson, reply, tooMany } from "@/lib/limit.ts";

export async function POST(req: Request) {
  const b = await readJson(req);
  if (b.website) return reply("Thank you!");
  const today = todayInIndia();
  const url = cleanUrl(b.url);
  if (typeof b.name !== "string" || b.name.trim().length < 3) return reply("Enter the name.", 400);
  if (!url) return reply("Enter a link that starts with https://", 400);
  if (isBlocked(url)) return reply("We don't list pages from that site. Is there an official page you can link instead?", 400);
  if (isListSite(url)) return reply("That's a list of events. Please link to the organiser's own page.", 400);
  if (isDay(b.deadline) && b.deadline < today) return reply("That deadline has already passed.", 400);
  const listing = cleanListing({ name: b.name, url, deadline: b.deadline, type: b.type, note: b.note }, today);
  if (!listing) return reply("Check the details and try again.", 400);
  if (!newOnly([listing], { urls: new Set(LISTINGS.map((l) => urlKey(l.url))), names: new Set(LISTINGS.map((l) => nameKey(l.name))) }).length) return reply("Good news: that one is already on the list.", 409);
  if (!ownerReady()) return reply("Suggestions aren't switched on yet. Please try again another day.", 503);
  if (tooMany(req, "suggest")) return reply("Too many tries. Wait 10 minutes and try again.", 429);
  try {
    await sendSuggestion(listing);
    return reply("Thank you!");
  } catch (e) {
    console.error("suggest", e);
    return reply("That didn't go through. Please try again later.", 502);
  }
}
