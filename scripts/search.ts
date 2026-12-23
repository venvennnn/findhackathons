// Runs only when started by hand. Finds new listings and opens a checklist on GitHub. Changes nothing on the site by itself.
import { cleanListing, nameKey, newOnly, showDay, sortListings, todayInIndia, urlKey, isOpen } from "../lib/listings.ts";
import { github } from "../lib/github.ts";
import { LABEL, itemsIn, reviewBody, split } from "../lib/review.ts";
import { claudeSearch, freshRates, mlContests, pageExists } from "../lib/sources.ts";
import { getListings, getSkipped, getState, saveState } from "./files.ts";

const dry = process.argv.includes("--dry"); // prints what it found instead of opening a checklist
const today = todayInIndia();
const listings = getListings(), state = getState();
const notes: string[] = [];
const say = (s: string) => { console.log(s); notes.push(s); };

const waiting = dry && !process.env.GITHUB_TOKEN ? [] : ((await github("GET", `/issues?state=open&labels=${LABEL}&per_page=100`)) as { body: string | null }[]).flatMap((i) => itemsIn(i.body ?? "", today));
const old = [...listings, ...getSkipped(), ...waiting];
const known = { urls: new Set(old.map((l) => urlKey(l.url))), names: new Set(old.map((l) => nameKey(l.name))) };

state.rates = await freshRates(state.rates, today).catch((e) => { console.log(`Kept the old exchange rates: ${e.message}`); return state.rates; });
const jobs: [string, Promise<unknown[]>][] = [["ML Contests", mlContests(today)]];
if (process.env.ANTHROPIC_API_KEY) jobs.push(["Claude web search", claudeSearch(today, listings.filter((l) => isOpen(l, today)).map((l) => l.name), say)]);
else say("The Claude web search is off, because ANTHROPIC_API_KEY isn't set. Only ML Contests was checked.");

const done = await Promise.allSettled(jobs.map(([, p]) => p));
const rough = done.flatMap((d, i) => {
  if (d.status === "fulfilled") { console.log(`${jobs[i][0]}: ${d.value.length}`); return d.value; }
  say(`${jobs[i][0]} didn't work today: ${d.reason?.message}`);
  return [];
});
if (done.every((d) => d.status === "rejected")) throw new Error("No source worked today");

const clean = newOnly(rough.map((x) => cleanListing(x, today)).filter((x) => x !== null).filter((x) => x.audience !== "students"), known);
const alive = await Promise.all(clean.map((l) => pageExists(l.url)));
const finds = sortListings(clean.filter((_, i) => alive[i]), "date", state.rates);
console.log(`${finds.length} new`);

if (dry) console.log(finds.length ? reviewBody(finds, state.rates, "") : "Nothing new.");
else {
  const parts = finds.length ? split(finds, state.rates) : [];
  for (const [i, part] of parts.entries())
    await github("POST", "/issues", {
      title: `${finds.length} new to review, ${showDay(today)}${parts.length > 1 ? ` (part ${i + 1} of ${parts.length})` : ""}`,
      labels: [LABEL], assignees: process.env.GITHUB_REPOSITORY_OWNER ? [process.env.GITHUB_REPOSITORY_OWNER] : [],
      body: reviewBody(part, state.rates, ["The search found these. Details come from web pages and can be wrong, so open the link when something looks off.", ...notes].join("\n\n")),
    });
  state.lastSearch = today;
  saveState(state);
}
