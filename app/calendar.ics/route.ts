import { calendarFile, calendarName } from "@/lib/calendar.ts";
import { LISTINGS, RATES } from "@/lib/data.ts";
import { addDays, matches, queryToPicks, sortListings, todayInIndia } from "@/lib/listings.ts";

export function GET(req: Request) {
  const picks = queryToPicks(new URL(req.url).searchParams);
  const from = addDays(todayInIndia(), -30); // recent ones stay, so they don't vanish from people's calendars at once
  const list = sortListings(LISTINGS.filter((l) => l.deadline && l.deadline >= from && matches(l, picks)), "date", RATES);
  return new Response(calendarFile(list, calendarName(picks), RATES), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="findhackathons.ics"', "Cache-Control": "public, max-age=0, s-maxage=3600" },
  });
}
