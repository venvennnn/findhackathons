// Runs when a checklist is closed. Ticked listings go on the site; the rest are remembered so they don't come back.
import { appendFileSync, readFileSync } from "node:fs";
import { nameKey, newOnly, todayInIndia, urlKey } from "../lib/listings.ts";
import { LABEL, readReview } from "../lib/review.ts";
import { getListings, getSkipped, saveListings, saveSkipped } from "./files.ts";

const { issue } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH!, "utf8"));
if (issue.state !== "closed" || !issue.labels.some((l: { name: string }) => l.name === LABEL)) throw new Error("Not a closed checklist");

const today = todayInIndia();
const { yes, no, expired } = readReview(issue.body ?? "", today);
const listings = getListings();
const have = { urls: new Set(listings.map((l) => urlKey(l.url))), names: new Set(listings.map((l) => nameKey(l.name))) };
const fresh = newOnly(yes, have);
const ids = new Set(listings.map((l) => l.id));
for (const l of fresh) {
  const base = l.id;
  for (let n = 2; ids.has(l.id); n++) l.id = `${base}-${n}`;
  ids.add(l.id);
  l.added = today;
}
saveListings([...listings, ...fresh]);
const skipped = getSkipped();
saveSkipped([...skipped, ...no.map((l) => ({ name: l.name, url: l.url, on: today }))].slice(-3000));

const said = [fresh.length ? `Added ${fresh.length}: ${fresh.map((l) => l.name.replace(/[@<>[\]`*_]/g, " ")).join(", ")}. The site updates in a few minutes.` : "Nothing was ticked, so the site stays as it is."];
if (yes.length > fresh.length) said.push(`${yes.length - fresh.length} already on the site, so left out.`);
if (no.length) said.push(`${no.length} not ticked and won't be suggested again.`);
if (expired) said.push(`${expired} left out because the deadline has passed or the details were damaged.`);

console.log(said.join("\n"));
if (process.env.REPLY_FILE) appendFileSync(process.env.REPLY_FILE, said.join("\n\n") + "\n");
