"use client";
import Link from "next/link";
import { useDeferredValue, useMemo, useState, type FormEvent } from "react";
import { type Count } from "@/lib/counts.ts";
import { calendarName, feedLinks, googleLink } from "@/lib/calendar.ts";
import { FILTERS, KIND_NAME, NO_PICKS, alsoHost, runBy, type FilterKey, type Listing, type Picks, type Rates, type Sort, dateText, leftText, matches, picksText, placeText, prizeText, showDay, sortListings, topicName } from "@/lib/listings.ts";
import { LIST_PAGES, type ListPage } from "@/lib/pages.ts";
import { COFFEE, NEWSLETTER, SITE_NAME, TAGLINE } from "@/lib/site.ts";
import { Calendar, Clock, Cup, Info, Lines, Mail, Plus } from "./icons.tsx";

const STEP = 60;
const SORTS: [Sort, string][] = [["date", "Deadline"], ["high", "Highest prize"], ["low", "Lowest prize"]];

async function post(path: string, body: object): Promise<{ ok: boolean; message: string }> {
  try {
    return await (await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
  } catch {
    return { ok: false, message: "That didn't go through. Check your connection and try again." };
  }
}

export default function Directory({ page, listings, rates, today, counts, canSuggest }: { page?: ListPage; listings: Listing[]; rates: Rates; today: string; counts: Count[]; canSuggest: boolean }) {
  const [picks, setPicks] = useState<Picks>(page?.picks ?? NO_PICKS);
  const [sort, setSort] = useState<Sort>("date");
  const [shown, setShown] = useState(STEP);
  const [open, setOpen] = useState<"" | "calendar" | "suggest">("");
  const [filtersOpen, setFiltersOpen] = useState(false); // only matters on phones
  const slow = useDeferredValue(picks);
  const rows = useMemo(() => sortListings(listings.filter((l) => matches(l, slow)), sort, rates), [listings, slow, sort, rates]);
  const counted = useMemo(() => FILTERS.map((f) => ({ ...f, options: f.options.filter(([v]) => !v || listings.some((l) => matches(l, { ...NO_PICKS, [f.key]: v }))).map(([v, label]) => ({ v, label, n: listings.filter((l) => matches(l, { ...slow, [f.key]: v })).length })) })), [listings, slow]);
  const soon = useMemo(() => sortListings(listings.filter((l) => l.deadline && matches(l, page?.picks ?? NO_PICKS)), "date", rates).slice(0, 9), [listings, rates, page]);
  const dated = rows.filter((l) => l.deadline).length;
  const links = feedLinks(picks);
  const said = picksText(picks);

  const change = (next: Partial<Picks>) => { setPicks((p) => ({ ...p, ...next })); setShown(STEP); };
  const pickers = (key: FilterKey, options: { v: string; label: string; n: number }[]) =>
    options.map((o) => (
      <span className="pick" key={o.v}>
        <button type="button" aria-pressed={picks[key] === o.v} onClick={() => change({ [key]: o.v })}>{o.label}</button>
        <span className="small">({o.n})</span>
      </span>
    ));
  const topic = counted.find((f) => f.key === "topic")!;

  return (
    <div className="wrap">
      <header className="top">
        <div>
          {page
            ? <><p className="brand"><Link href="/">{SITE_NAME}</Link></p><h1>{page.name}</h1><p>{page.intro}</p></>
            : <h1><span className="brand">{SITE_NAME}</span> <span className="tag">{TAGLINE}</span></h1>}
        </div>
        <nav aria-label="On this page">
          <a href="#soon"><Clock />Closing soon</a>
          <a href="#list"><Lines />Full list</a>
          <a href="#email"><Mail />Newsletter</a>
          {canSuggest && <a href="#add" onClick={() => setOpen("suggest")}><Plus />Add a hackathon</a>}
          <a href="#about"><Info />About</a>
        </nav>
      </header>

      <main>
        <div className="search" role="search">
          <label htmlFor="q">Search the list</label>
          <input id="q" className="box" type="search" value={picks.q} maxLength={80} onChange={(e) => change({ q: e.target.value })} placeholder="try: Kaggle, Bengaluru, voice" />
          <button type="button" className="btn" onClick={() => { change(NO_PICKS); setSort("date"); }}>Clear all</button>
        </div>

        {counts.length > 0 && (
          <div className="counters">
            {counts.map((c) => (
              <div className="counter" key={c.label} role="img" aria-label={`${c.label}: ${c.n}`}>
                <span>{c.label}</span>
                <span className="digits">{String(c.n).padStart(6, "0").split("").map((d, i) => <i key={i}>{d}</i>)}</span>
              </div>
            ))}
          </div>
        )}

        <button type="button" className="btn fold" aria-expanded={filtersOpen} aria-controls="filters" onClick={() => setFiltersOpen(!filtersOpen)}>{filtersOpen ? "Hide filters" : said ? `Filters: ${said}` : "Show filters"}</button>
        <div id="filters" className={filtersOpen ? "open" : ""}>
        <div className="filters">
          {counted.filter((f) => f.key !== "topic").map((f) => <div key={f.key} role="group" aria-label={f.label}><h2>{f.label}</h2>{pickers(f.key, f.options)}</div>)}
        </div>
        <div className="topics" role="group" aria-label="Topic"><h2>Topic</h2><div>{pickers("topic", topic.options)}</div></div>
        </div>

        <div className="pair">
          <section className="panel" id="soon">
            <h2>Closing soon</h2>
            <ul>{soon.map((l) => <li key={l.id}><a href={l.url} target="_blank" rel="noopener">{l.name}</a> <span className="left">{leftText(l, today)}</span></li>)}</ul>
          </section>
          <div className="stack">
            <Newsletter />
            <Coffee />
          </div>
        </div>

        <div className="bar" id="list">
          <h2>{picks.type ? FILTERS[0].options.find(([v]) => v === picks.type)![1] : "Full list"}</h2>
          <div className="sort" role="group" aria-label="Sort the list">
            <span>Sort by:</span>
            {SORTS.map(([v, label]) => <button key={v} type="button" aria-pressed={sort === v} onClick={() => { setSort(v); setShown(STEP); }}>{label}</button>)}
          </div>
          <span aria-live="polite">{rows.length} found</span>
        </div>

        <div className="tools" id="add">
          <div>
            <button type="button" className="btn" disabled={!dated} aria-expanded={open === "calendar"} onClick={() => setOpen(open === "calendar" ? "" : "calendar")}>Add all {dated} to your calendar</button>
            <span>{said ? `Only what your filters show: ${said}` : "Choose filters above to add only some of them."}</span>
            {canSuggest && <button type="button" className="btn" aria-expanded={open === "suggest"} onClick={() => setOpen(open === "suggest" ? "" : "suggest")}><Plus />Add a missing hackathon</button>}
          </div>
          {open === "calendar" && (
            <div className="drop">
              <p>These deadlines go into their own calendar, called &ldquo;{calendarName(picks)}&rdquo;. You can hide or remove it at any time. New listings that match your filters are added to it by themselves, usually within a day.</p>
              <p className="row"><a className="btn" href={links.google} target="_blank" rel="noopener">Google Calendar</a><a className="btn" href={links.feed}>Apple or Outlook</a></p>
              <p className="small">For Google Calendar, do this on a computer. The phone app can&rsquo;t add a new calendar, but it shows it afterwards.</p>
            </div>
          )}
          {open === "suggest" && <Suggest />}
        </div>

        <div className="cols head" aria-hidden="true"><div className="c1">Deadline</div><div className="c2">Name</div><div className="c3">Host, type, topic</div><div className="c4">Prize (US dollars)</div></div>
        {!rows.length && <p className="none">Nothing matches. Choose &ldquo;Clear all&rdquo; to see the whole list again.</p>}
        {rows.slice(0, shown).map((l) => <Row key={l.id} l={l} rates={rates} today={today} />)}
        {rows.length > shown && <p className="more"><button type="button" className="btn" onClick={() => setShown(shown + STEP)}>Show {Math.min(STEP, rows.length - shown)} more of {rows.length - shown}</button></p>}
      </main>

      <footer className="foot" id="about">
        <nav className="lists" aria-label="Popular lists">
          {page && <Link href="/">All hackathons, contests and grants</Link>}
          {LIST_PAGES.filter((p) => p.slug !== page?.slug).map((p) => <Link key={p.slug} href={`/${p.slug}`}>{p.name}</Link>)}
        </nav>
        <p>{SITE_NAME} collects open hackathons, machine learning contests and startup grants from around the web. Every new listing is checked by a person before it goes up.</p>
        <p>Dates and rules can change. Check the official page before you apply.</p>
        <p>Prizes in other currencies are changed to US dollars at rates from {showDay(rates.date)}, so &ldquo;about&rdquo; means rounded.</p>
        <p className="small">The newsletter runs on Substack, so this site never sees or stores your email address.</p>
      </footer>
    </div>
  );
}

function Row({ l, rates, today }: { l: Listing; rates: Rates; today: string }) {
  const add = googleLink(l, rates);
  const prize = prizeText(l.prize, rates);
  return (
    <article className="cols">
      <div className="c1"><span className="day">{dateText(l)}</span><span>{leftText(l, today)}</span></div>
      <div className="c2">
        <a className="name" href={l.url} target="_blank" rel="noopener">{l.name}</a>
        {l.region === "india" && <span className="india">India</span>}
        {add && <a className="cal" href={add} target="_blank" rel="noopener nofollow" aria-label={`Add ${l.name} to Google Calendar`} title="Add to Google Calendar"><Calendar /></a>}
        {l.note && <div>{l.note}</div>}
        <div className="where">{[alsoHost(l), placeText(l), l.dates, l.results && `Results: ${l.results}`].filter(Boolean).join(" - ")}</div>
      </div>
      <div className="c3">{runBy(l)}, <span className={l.type}>{KIND_NAME[l.type]}</span><div className="small">{l.topics.map(topicName).join(", ") || "Topic not listed"}</div></div>
      <div className="c4">{prize === "Not listed" ? <span className="small">Not listed</span> : <span className="prize">{prize}</span>}</div>
    </article>
  );
}

const Trap = () => <div className="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>;

const Coffee = () => (
  <section className="panel" id="coffee">
    <h2><Cup />Buy me a coffee</h2>
    <p>If the list helped you, a coffee helps me keep it going.</p>
    <p><a className="btn" href={COFFEE} target="_blank" rel="noopener">Buy me a coffee</a></p>
  </section>
);

const Newsletter = () => (
  <section className="panel" id="email">
    <h2><Mail />Get new hackathons by email</h2>
    <p>What&rsquo;s new and what&rsquo;s closing soon, in our free newsletter on Substack.</p>
    <p><a className="btn" href={NEWSLETTER} target="_blank" rel="noopener">Subscribe on Substack</a></p>
  </section>
);

function Suggest() {
  const [state, setState] = useState<"ready" | "busy" | "done">("ready");
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setState("busy"); setError("");
    const r = await post("/api/suggest", f);
    setState(r.ok ? "done" : "ready"); setError(r.ok ? "" : r.message);
  }
  return (
    <div className="drop">
      <h3>Add a missing hackathon or grant</h3>
      {state === "done" ? (
        <><p role="status"><b>Thank you!</b> We&rsquo;ll check it and add it if it&rsquo;s open.</p><button type="button" className="btn" onClick={() => setState("ready")}>Send another</button></>
      ) : (
        <form onSubmit={submit}>
          <p>Know one that isn&rsquo;t listed? Send it in. We check every one before it goes on the site.</p>
          <div className="fields">
            <label>Name<input className="box" name="name" required minLength={3} maxLength={140} placeholder="Name of the event" /></label>
            <label>Link to the official page<input className="box" name="url" type="url" required maxLength={500} placeholder="https://" /></label>
            <label>What is it?<select className="box" name="type" defaultValue="hackathon">{Object.entries(KIND_NAME).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
            <label>Deadline, if you know it<input className="box" name="deadline" type="date" /></label>
          </div>
          <Trap />
          <div className="row"><button className="btn" disabled={state === "busy"}>{state === "busy" ? "Sending" : "Send it in"}</button><span role="alert" className="error">{error}</span></div>
        </form>
      )}
    </div>
  );
}
