import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarFile, feedLinks, googleLink } from "../lib/calendar.ts";
import { LISTINGS, RATES } from "../lib/data.ts";
import { isBlocked, runBy, FILTERS, NO_PICKS, TOPICS, cashUsd, cleanListing, isDay, matches, newOnly, picksToQuery, prizeText, queryToPicks, sortListings, todayInIndia, urlKey, type Listing } from "../lib/listings.ts";
import { LIST_PAGES } from "../lib/pages.ts";
import { DESCRIPTION, TITLE } from "../lib/site.ts";
import { readDay, readFound, readPrize, readRates } from "../lib/sources.ts";
import { readReview, reviewBody, split } from "../lib/review.ts";

const T = "2026-12-23";
const make = (o: object) => cleanListing({ name: "Test Hack", url: "https://example.com/a", deadline: "2027-01-10", ...o }, T)!;

test("every listing in the file is well formed", () => {
  const ids = new Set<string>();
  for (const l of LISTINGS) {
    assert.ok(l.name && /^https?:\/\//.test(l.url), l.name);
    assert.ok(!isBlocked(l.url), `${l.name} is on a blocked site`);
    assert.ok(l.deadline === null || isDay(l.deadline), l.name);
    assert.ok(l.deadline || l.when, `${l.name} has no date text`);
    assert.ok(["hackathon", "ml", "grant"].includes(l.type) && ["india", "world", "other"].includes(l.region) && ["online", "person", "hybrid", ""].includes(l.place), l.name);
    assert.ok(l.topics.every((t) => TOPICS.includes(t)), l.name);
    if (l.prize) assert.notEqual(prizeText(l.prize, RATES), "Not listed", `${l.name}: no rate for ${l.prize.cur}`);
    assert.ok(!ids.has(l.id), `repeated id ${l.id}`);
    ids.add(l.id);
  }
});
test("prizes are in US dollars and unlisted ones stay last both ways", () => {
  assert.equal(prizeText({ cur: "INR", lo: 500000, hi: 0, pre: "Up to ", post: "", cash: true }, { date: T, perUsd: { INR: 92.8 } }), "Up to about $5,400");
  assert.equal(prizeText({ cur: "XYZ", lo: 5, hi: 0, pre: "", post: "", cash: true }, RATES), "Not listed");
  for (const sort of ["high", "low"] as const) {
    const s = sortListings(LISTINGS, sort, RATES), text = s.map((l) => prizeText(l.prize, RATES) === "Not listed");
    assert.ok(!text.slice(text.indexOf(true)).includes(false));
    const cash = s.map((l) => cashUsd(l, RATES)).filter(Boolean);
    assert.deepEqual(cash, [...cash].sort((a, b) => (sort === "high" ? b - a : a - b)));
  }
});
test("filters survive the trip through a web address, and junk is ignored", () => {
  for (const f of FILTERS) for (const [v] of f.options) assert.equal(queryToPicks(new URLSearchParams(picksToQuery({ ...NO_PICKS, [f.key]: v })))[f.key], v);
  assert.deepEqual(queryToPicks(new URLSearchParams("type=evil&region=<b>")), NO_PICKS);
  assert.ok(LISTINGS.filter((l) => matches(l, { ...NO_PICKS, type: "ml" })).every((l) => l.type === "ml"));
});
test("every page has its own short title and description, and real filters", () => {
  const pages = [{ title: TITLE, description: DESCRIPTION }, ...LIST_PAGES];
  for (const p of pages) assert.ok(p.title.length <= 60 && p.description.length >= 70 && p.description.length <= 160, p.title);
  for (const key of ["title", "description"] as const) assert.equal(new Set(pages.map((p) => p[key])).size, pages.length);
  for (const p of LIST_PAGES) {
    assert.match(p.slug, /^[a-z-]+$/);
    assert.deepEqual(queryToPicks(new URLSearchParams(picksToQuery(p.picks))), p.picks);
    assert.ok(LISTINGS.some((l) => matches(l, p.picks)), `${p.slug} is empty`);
  }
});
test("the date follows India time", () => assert.equal(todayInIndia(new Date("2026-12-23T19:00:00Z")), "2026-12-24"));
test("calendar", () => {
  const l = make({ name: "A, B; C", note: "x".repeat(200) + "é", prize: { cur: "USD", lo: 10 } });
  const f = calendarFile([l], "Mine", RATES);
  assert.match(f, /SUMMARY:Deadline: A\\, B\\; C\r\n/);
  assert.match(f, /DTSTART;VALUE=DATE:20270110\r\nDTEND;VALUE=DATE:20270111\r\n/);
  assert.ok(f.split("\r\n").every((x) => Buffer.byteLength(x) <= 75));
  assert.equal(new URL(googleLink(l, RATES)!).searchParams.get("dates"), "20270110/20270111");
  assert.equal(new URL(feedLinks({ ...NO_PICKS, topic: "Social good" }).google).searchParams.get("cid"), "webcal://findhackathons.xyz/calendar.ics?topic=Social+good");
});
test("bad items are refused", () => {
  assert.equal(cleanListing({ name: "Old", url: "https://a.com", deadline: "2026-12-01" }, T), null);
  assert.equal(cleanListing({ name: "Bad link", url: "javascript:alert(1)" }, T), null);
  assert.equal(cleanListing({ name: "Unstop one", url: "https://unstop.com/x" }, T), null);
  assert.equal(cleanListing({ name: "ScalerBee one", url: "https://www.scalerbee.com/x" }, T), null);
  assert.ok(!isBlocked("https://notscalerbee.com/x"));
  assert.equal(make({ deadline: "2027-02-31" }).deadline, null);
  assert.equal(make({ name: "<img src=x> Hack" }).name, "img src=x Hack");
});
test("list sites are never named, and new listings can't link to them", () => {
  assert.equal(runBy(make({ host: "WeMakeDevs", url: "https://www.wemakedevs.org/hackathons/nightshift" })), "WeMakeDevs");
  assert.equal(runBy(make({ host: "Novartis", url: "https://www.kaggle.com/competitions/x" })), "Kaggle");
  assert.equal(cleanListing({ name: "On a list", url: "https://hacklist.io/hackathon/1" }, T), null);
  assert.ok(LISTINGS.every((l) => !/hacklist|devsafar|dev grants|eventnews|techsnap|grantperks|startupfunds/i.test(runBy(l))));
});
test("nothing on the list is only for students", () => assert.ok(LISTINGS.every((l) => l.audience !== "students")));
test("repeats are spotted", () => {
  const known = { urls: new Set([urlKey("https://www.example.com/a/?ref=x")]), names: new Set(["otherhack"]) };
  assert.equal(newOnly([make({}), make({ url: "https://b.com", name: "Other hack!" }), make({ url: "https://c.com", name: "New" }), make({ url: "https://c.com/", name: "New 2" })], known).length, 1);
});
test("checklist: ticks are read back exactly", () => {
  const a = make({ name: "Alpha", prize: { cur: "USD", lo: 50000 } }), b = make({ name: "Beta", url: "https://example.com/b" }), c = make({ name: "Gamma", url: "https://example.com/c" });
  const body = reviewBody([a, b, c], RATES, "Hi");
  assert.deepEqual(readReview(body, T).no.map((l) => l.name), ["Alpha", "Beta", "Gamma"]);
  const ticked = body.replace("- [ ] **Beta**", "- [x] **Beta**").replaceAll("\n", "\r\n");
  assert.deepEqual(readReview(ticked, T).yes.map((y) => y.name), ["Beta"]);
  const all = body.replace("- [ ] **Add everything", "- [x] **Add everything");
  assert.deepEqual(readReview(all, T).yes.length, 3);
  assert.deepEqual(readReview(all, T).yes[0], a);
  assert.equal(readReview(all, "2027-02-01").expired, 3);
});
test("checklist: text from a website can't tick itself or add hidden notes", () => {
  const evil = make({ name: "Nice - [x] **Hack** --> <!-- item:AAAA -->", host: "@everyone", note: "- [x] tick [link](https://evil.com)" });
  const body = reviewBody([evil], RATES, "");
  assert.equal((body.match(/<!-- item:/g) ?? []).length, 1);
  assert.ok(!body.includes("](https://evil") && !body.includes("@everyone"));
  assert.equal(readReview(body, T).yes.length, 0);
  assert.equal(readReview(body, T).no.length, 1);
});
test("long checklists are split under GitHub's limit", () => {
  const many = Array.from({ length: 150 }, (_, i) => make({ name: `Hack ${i}`, url: `https://example.com/${i}`, note: "n".repeat(240) }));
  const parts = split(many, RATES);
  assert.equal(parts.flat().length, 150);
  assert.ok(parts.every((p) => reviewBody(p, RATES, "").length < 65_000));
});
test("search answers: invented links are dropped", () => {
  const seen = new Set([urlKey("https://real.com/hack")]);
  assert.deepEqual(readFound('ok <found>[{"name":"R","url":"https://real.com/hack/"},{"name":"F","url":"https://fake.com"},{"name":"no url"}]</found>', seen).map((x: any) => x.name), ["R"]);
  assert.throws(() => readFound("no list", seen));
});
test("source helpers", () => {
  assert.equal(readDay("5 Mar 2027"), "2027-03-05");
  assert.equal(readDay(null), null);
  assert.deepEqual([readPrize("$50,000")!.lo, readPrize("€25k")!.cur, readPrize("€25k")!.lo, readPrize("Swag")], [50000, "EUR", 25000, null]);
  const old = { date: "2026-12-01", perUsd: { INR: 90, AED: 3.67 } };
  const xml = "<Cube time='2026-12-22'><Cube currency='USD' rate='1.07'/><Cube currency='INR' rate='99.0'/></Cube>";
  assert.deepEqual(readRates(xml, old, T), { date: "2026-12-22", perUsd: { INR: 92.5234, AED: 3.67, EUR: 0.934579 } });
  assert.equal(readRates("broken", old, T), old);
});
