// Everything about a listing that both the website and the daily scripts need. No network, no secrets.
export const TOPICS = ["AI", "Software", "Web3", "Health", "Finance", "Climate", "Social good", "Hardware", "Games", "Education", "Security", "Open theme"] as const;
export type Topic = (typeof TOPICS)[number];
export type Kind = "hackathon" | "ml" | "grant";
export type Prize = { cur: string; lo: number; hi: number; pre: string; post: string; cash: boolean };
export type Listing = {
  id: string;
  name: string;
  host: string;
  type: Kind;
  topics: Topic[];
  region: "india" | "world" | "other"; // "other": tied to another country, or entry rules not known
  place: "online" | "person" | "hybrid" | "";
  city: string;
  deadline: string | null; // YYYY-MM-DD, in India time
  when: string; // shown when there is no deadline, such as "Any time"
  audience: "pro" | "students" | "";
  stages: ("idea" | "prototype")[]; // grants only
  prize: Prize | null;
  note: string;
  results: string;
  dates: string;
  url: string;
  added?: string; // day it was approved; missing on the first import
};
export type Rates = { date: string; perUsd: Record<string, number> };

export const KIND_NAME: Record<Kind, string> = { hackathon: "Hackathon", ml: "ML modelling", grant: "Grant" };
export const topicName = (t: string) => (t === "Web3" ? "Web3 and crypto" : t);

/* Dates */
export const todayInIndia = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
const utc = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
export const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(utc(d)).toISOString().slice(0, 10) === d;
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 864e5);
export const addDays = (d: string, n: number) => new Date(utc(d) + n * 864e5).toISOString().slice(0, 10);
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
export const showDay = (d: string) => `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
export const dateText = (l: Listing) => (l.deadline ? showDay(l.deadline) : l.when);
export function leftText(l: Listing, today: string) {
  if (!l.deadline) return l.when === "Any time" ? "Open all year" : "";
  const n = daysBetween(today, l.deadline);
  return n < 0 ? "Closed" : n === 0 ? "Last day" : n === 1 ? "1 day left" : `${n} days left`;
}
export const isOpen = (l: Listing, today: string) => !l.deadline || l.deadline >= today;

/* Prizes, always shown in US dollars */
function dollars(n: number) {
  if (n <= 0) return "$0";
  const step = 10 ** Math.max(0, Math.floor(Math.log10(n)) - (n < 10000 ? 1 : 2));
  return "$" + (Math.round(n / step) * step).toLocaleString("en-US");
}
export const inUsd = (n: number, cur: string, r: Rates) => (cur === "USD" ? n : r.perUsd[cur] ? n / r.perUsd[cur] : 0);
export function prizeText(p: Prize | null, r: Rates) {
  if (!p || !p.lo || (p.cur !== "USD" && !r.perUsd[p.cur])) return "Not listed";
  const show = (n: number) => (p.cur === "USD" ? "$" + n.toLocaleString("en-US") : dollars(inUsd(n, p.cur, r)));
  const about = p.cur === "USD" ? "" : p.pre ? "about " : "About ";
  return p.pre + about + show(p.lo) + (p.hi ? ` to ${show(p.hi)}` : "") + p.post;
}
export const cashUsd = (l: Listing, r: Rates) => (l.prize?.cash ? inUsd(l.prize.hi || l.prize.lo, l.prize.cur, r) : 0);
// Cash first, then credits, investments and shared pools, then "Not listed".
const prizeGroup = (l: Listing, r: Rates) => (cashUsd(l, r) ? 0 : prizeText(l.prize, r) !== "Not listed" ? 1 : 2);

/* Where it is listed */
const SITES: [string, string][] = [["hack2skill.", "Hack2skill"], ["hackerearth.", "HackerEarth"], ["kaggle.", "Kaggle"], ["zindi.", "Zindi"], ["devpost.", "Devpost"], ["drivendata.", "DrivenData"], ["devfolio.", "Devfolio"], ["hackquest.", "HackQuest"], ["hackster.", "Hackster"], ["codabench.", "Codabench"], ["crunchdao.", "CrunchDAO"], ["synapse.", "Synapse"], ["hackindia.", "HackIndia"], ["taikai.", "TAIKAI"], ["lablab.", "lablab.ai"], ["dorahacks.", "DoraHacks"], ["aicrowd.", "AIcrowd"], ["lu.ma", "Luma"], ["luma.com", "Luma"], ["huggingface.", "Hugging Face"]];
/** The platform it runs on, such as Kaggle or Devpost; otherwise whoever is running it. List sites are never named. */
const platform = (url: string) => SITES.find(([k]) => new URL(url).hostname.includes(k))?.[1];
export const runBy = (l: Listing) => platform(l.url) ?? (l.host || "Host not listed");
/** The host, when the first column doesn't already show it. */
export const alsoHost = (l: Listing) => (l.host && l.host !== runBy(l) ? l.host : "");
export const placeText = (l: Listing) => [l.place === "online" ? "Online" : l.place === "person" ? "In person" : l.place === "hybrid" ? "Online and in person" : "", l.city].filter(Boolean).join(", ");

/* Filters: the same words work in the page and in the calendar address */
export const FILTERS = [
  { key: "type", label: "What", options: [["", "Everything"], ["hackathon", "Hackathons"], ["ml", "ML modelling"], ["grant", "Grants"]] },
  { key: "region", label: "Who can enter", options: [["", "Any country"], ["india", "India focused"], ["world", "Open worldwide"]] },
  { key: "place", label: "Where", options: [["", "Anywhere"], ["online", "Online"], ["person", "In person"]] },
  { key: "for", label: "For", options: [["", "Anyone"], ["pro", "Working professionals"], ["students", "Students only"]] },
  { key: "stage", label: "Startup stage (grants)", options: [["", "Any stage"], ["idea", "Just an idea"], ["prototype", "Prototype ready"]] },
  { key: "topic", label: "Topic", options: [["", "All topics"], ...TOPICS.map((t) => [t, topicName(t)])] },
] as { key: FilterKey; label: string; options: [string, string][] }[];
export type FilterKey = "type" | "region" | "place" | "for" | "stage" | "topic";
export type Picks = Record<FilterKey, string> & { q: string };
export const NO_PICKS: Picks = { type: "", region: "", place: "", for: "", stage: "", topic: "", q: "" };
export type Sort = "date" | "high" | "low";

export function matches(l: Listing, p: Picks) {
  const q = p.q.trim().toLowerCase();
  return (
    (!p.type || l.type === p.type) &&
    (!p.region || l.region === p.region) &&
    (!p.place || l.place === p.place || l.place === "hybrid") &&
    (!p.for || l.audience === p.for) &&
    (!p.stage || (l.type === "grant" && l.stages.includes(p.stage as "idea"))) &&
    (!p.topic || l.topics.includes(p.topic as Topic)) &&
    (!q || [l.name, l.host, l.note, l.city, runBy(l), KIND_NAME[l.type], placeText(l), l.region === "india" ? "India" : "", ...l.topics.map(topicName)].join(" ").toLowerCase().includes(q))
  );
}
const byDate = (a: Listing, b: Listing) => (a.deadline ?? (a.when === "Any time" ? "9998" : "9999")).localeCompare(b.deadline ?? (b.when === "Any time" ? "9998" : "9999")) || a.name.localeCompare(b.name);
export function sortListings(list: Listing[], sort: Sort, r: Rates) {
  return [...list].sort((a, b) => {
    if (sort === "date") return byDate(a, b);
    const group = prizeGroup(a, r) - prizeGroup(b, r);
    const gap = cashUsd(a, r) - cashUsd(b, r);
    return group || (sort === "high" ? -gap : gap) || byDate(a, b);
  });
}
export function picksToQuery(p: Picks) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v.trim()) s.set(k, v.trim());
  return s.toString();
}
export function queryToPicks(s: URLSearchParams): Picks {
  const p = { ...NO_PICKS };
  for (const f of FILTERS) {
    const v = s.get(f.key) ?? "";
    if (f.options.some(([o]) => o === v)) p[f.key] = v;
  }
  p.q = (s.get("q") ?? "").slice(0, 80);
  return p;
}
export function picksText(p: Picks) {
  const names = FILTERS.filter((f) => p[f.key]).map((f) => f.options.find(([o]) => o === p[f.key])![1]);
  return [...names, ...(p.q.trim() ? [`"${p.q.trim()}"`] : [])].join(", ");
}

/* Big enough for an alert: Rs 10 lakh or more in cash, or a very well-known host */
const KNOWN = /\b(google|deepmind|kaggle|nasa|openai|anthropic|microsoft|nvidia|amazon|aws|meta|apple|isro|y combinator)\b/i;
export const isBig = (l: Listing, r: Rates) => cashUsd(l, r) >= inUsd(1_000_000, "INR", r) || (l.type !== "grant" && KNOWN.test(l.host));

/* Spotting repeats */
export function urlKey(url: string) {
  const u = new URL(url);
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|ref$|source$|fbclid|gclid)/.test(k)) u.searchParams.delete(k);
  return (u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/+$/, "") + (u.search || "")).toLowerCase();
}
export const nameKey = (n: string) => n.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "");

/* Turning anything a person, a website or the search sends us into a clean listing, or null */
const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f<>]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
const oneOf = <T extends string>(v: unknown, all: readonly T[], or: T): T => (all.includes(v as T) ? (v as T) : or);
export function cleanUrl(v: unknown): string | null {
  try {
    const u = new URL(String(v).trim());
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || u.username || u.href.length > 500) return null;
    return u.href;
  } catch {
    return null;
  }
}
/** Sites we never list from. The daily search and the suggestion form both follow this. */
export const BLOCKED = ["unstop.com", "scalerbee.com"];
const onAny = (url: string, sites: string[]) => sites.some((b) => new URL(url).hostname === b || new URL(url).hostname.endsWith(`.${b}`));
export const isBlocked = (url: string) => onAny(url, BLOCKED);
/** Sites that only list other people's events. New listings must link to the organiser's own page instead. */
export const LIST_SITES = ["hacklist.io", "devgrantsdaily.com", "devsafar.app", "eventnews.in", "techsnap.in", "grantperks.com", "startupfunds.in", "questd.ai", "schemeinfo.com", "slvdiscovery.com", "hackathonmaxxing.com", "mlcontests.com"];
export const isListSite = (url: string) => onAny(url, LIST_SITES);
export function cleanListing(raw: any, today: string): Listing | null {
  const name = line(raw?.name, 140);
  const url = cleanUrl(raw?.url);
  if (name.length < 3 || !url || isBlocked(url) || isListSite(url)) return null;
  const deadline = isDay(raw.deadline) ? raw.deadline : null;
  if (deadline && (deadline < today || daysBetween(today, deadline) > 730)) return null;
  const type = oneOf<Kind>(raw.type, ["hackathon", "ml", "grant"], "hackathon");
  const p = raw.prize;
  const num = (v: unknown) => (typeof v === "number" && v > 0 && v < 1e12 ? Math.round(v) : 0);
  const prize: Prize | null = p && num(p.lo) && /^[A-Z]{3}$/.test(p.cur) ? { cur: p.cur, lo: num(p.lo), hi: num(p.hi) > num(p.lo) ? num(p.hi) : 0, pre: line(p.pre, 12) ? line(p.pre, 12) + " " : "", post: line(p.post, 40) ? " " + line(p.post, 40) : "", cash: p.cash !== false } : null;
  return {
    id: name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "listing",
    name, host: line(raw.host, 100), type,
    topics: (Array.isArray(raw.topics) ? TOPICS.filter((t) => raw.topics.includes(t)) : []).slice(0, 3),
    region: oneOf(raw.region, ["india", "world", "other"], "other"),
    place: oneOf(raw.place, ["online", "person", "hybrid", ""], ""),
    city: line(raw.city, 60), deadline, when: deadline ? "" : raw.when === "Any time" ? "Any time" : "Date not listed",
    audience: oneOf(raw.audience, ["pro", "students", ""], ""),
    stages: type === "grant" && Array.isArray(raw.stages) ? (["idea", "prototype"] as const).filter((x) => raw.stages.includes(x)) : [],
    prize, note: line(raw.note, 240), results: line(raw.results, 80), dates: line(raw.dates, 60), url,
  };
}
export function newOnly(finds: Listing[], known: { urls: Set<string>; names: Set<string> }) {
  const urls = new Set(known.urls), names = new Set(known.names);
  return finds.filter((l) => {
    const u = urlKey(l.url), n = nameKey(l.name);
    if (urls.has(u) || names.has(n)) return false;
    urls.add(u); names.add(n);
    return true;
  });
}
