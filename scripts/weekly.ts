// The Monday email: what was added in the last 7 days, and what closes in the next 10.
import { addDays, daysBetween, isOpen, sortListings, todayInIndia } from "../lib/listings.ts";
import { mailReady, sendToList, weeklyEmail } from "../lib/mail.ts";
import { freshRates } from "../lib/sources.ts";
import { getListings, getState, saveState } from "./files.ts";

const dry = process.argv.includes("--dry");
const today = todayInIndia(), state = getState();
if (!dry) { // keeps the dollar prizes on the site up to date
  state.rates = await freshRates(state.rates, today).catch((e) => { console.log(`Kept the old exchange rates: ${e.message}`); return state.rates; });
  saveState(state);
}
const open = getListings().filter((l) => isOpen(l, today));
const fresh = sortListings(open.filter((l) => l.added && daysBetween(l.added, today) <= 7), "high", state.rates);
const isNew = new Set(fresh.map((l) => l.id));
const soon = open.filter((l) => l.deadline && l.deadline > today && l.deadline <= addDays(today, 10) && !isNew.has(l.id));
const closing = sortListings(sortListings(soon, "high", state.rates).slice(0, 12), "date", state.rates); // the 12 biggest, soonest first
const mail = weeklyEmail(fresh, closing, state.rates, today);
console.log(`${fresh.length} new, ${closing.length} closing soon`);
if (dry) console.log(`${mail.subject}\n\n${mail.text}`);
else if (!mailReady()) console.log("Not sent: RESEND_API_KEY isn't set.");
else if (state.lastWeekly && daysBetween(state.lastWeekly, today) < 6) console.log(`Not sent: this week's email went out on ${state.lastWeekly}.`);
else if (!fresh.length && !closing.length) console.log("Not sent: nothing new and nothing closing.");
else {
  const n = await sendToList("weekly", mail);
  console.log(n ? `Sent to ${n}` : "Not sent: nobody has signed up yet.");
  if (n) { state.lastWeekly = today; saveState(state); }
}
