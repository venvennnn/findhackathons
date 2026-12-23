// Prints the newsletter, ready to paste into Substack: what was added in the last 7 days, and what closes in the next 10.
import { type Listing, KIND_NAME, addDays, dateText, daysBetween, isOpen, leftText, prizeText, sortListings, todayInIndia } from "../lib/listings.ts";
import { SITE_URL } from "../lib/site.ts";
import { getListings, getState } from "./files.ts";

const today = todayInIndia(), { rates } = getState();
const open = getListings().filter((l) => isOpen(l, today));
const fresh = sortListings(open.filter((l) => l.added && daysBetween(l.added, today) <= 7), "high", rates);
const soon = open.filter((l) => l.deadline && l.deadline > today && l.deadline <= addDays(today, 10) && !fresh.includes(l));
const closing = sortListings(sortListings(soon, "high", rates).slice(0, 12), "date", rates); // the 12 biggest, soonest first
const row = (l: Listing) => `${l.name}\n${KIND_NAME[l.type]}, ${prizeText(l.prize, rates)}, ${[dateText(l), leftText(l, today)].filter(Boolean).join(", ")}\n${l.note ? `${l.note}\n` : ""}${l.url}\n`;
const title = [fresh.length && `${fresh.length} new this week`, closing.length && `${closing.length} closing soon`].filter(Boolean).join(", ") || "Nothing new this week";
console.log([title, fresh.length && `NEW THIS WEEK\n\n${fresh.map(row).join("\n")}`, closing.length && `CLOSING IN THE NEXT 10 DAYS\n\n${closing.map(row).join("\n")}`, `Full list: ${SITE_URL}`].filter(Boolean).join("\n\n"));
