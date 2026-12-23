// Runs the real scripts and mail code against a pretend Resend, GitHub and Claude on this machine.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { promisify } from "node:util";
import { addDays, cleanListing, todayInIndia } from "../lib/listings.ts";
import { reviewBody } from "../lib/review.ts";
import { RATES } from "../lib/data.ts";

const run = promisify(execFile);
const today = todayInIndia();
let base = "";
let log: { method: string; path: string; body: any }[] = [];
const segments: { id: string; name: string }[] = [], contacts = new Map<string, { id: string; email: string; unsubscribed: boolean; in: Set<string> }>();
const claudeFinds = [
  { name: "Brand New Agent Hack", host: "Google", type: "hackathon", topics: ["AI"], region: "world", place: "online", deadline: addDays(today, 20), prize: { cur: "INR", lo: 2000000 }, url: "https://localhost.example/new" },
  { name: "Made Up Hack", url: "https://nowhere.example/x", deadline: addDays(today, 9) },
];
const server = createServer(async (req, res) => {
  let raw = ""; for await (const c of req) raw += c;
  const path = decodeURIComponent(req.url!), body = raw ? JSON.parse(raw) : null, m = req.method!;
  log.push({ method: m, path, body });
  const send = (v: unknown, s = 200) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(v)); };
  if (path === "/v1/messages") return send({ stop_reason: "end_turn", content: [{ type: "web_search_tool_result", content: [{ url: claudeFinds[0].url }] }, { type: "text", text: `<found>${JSON.stringify(claudeFinds)}</found>` }] });
  if (path.startsWith("/repos/")) return m === "GET" ? send([]) : send({ number: 1 }, 201);
  if (path.startsWith("/segments?")) return send({ data: segments, has_more: false });
  if (path === "/segments") { const s = { id: `s${segments.length + 1}`, name: body.name }; segments.push(s); return send(s, 201); }
  let x = path.match(/^\/segments\/(\w+)\/contacts/);
  if (x) return send({ has_more: false, data: [...contacts.values()].filter((c) => c.in.has(x![1])) });
  x = path.match(/^\/contacts\/([^/]+)\/segments\/(\w+)$/);
  if (x) { contacts.get(x[1])!.in.add(x[2]); return send({ id: x[2] }); }
  x = path.match(/^\/contacts\/([^/]+)$/);
  if (x && m === "PATCH") { const c = contacts.get(x[1]); if (!c) return send({ message: "not found" }, 404); Object.assign(c, body); return send({ id: c.id }); }
  if (path === "/contacts") { contacts.set(body.email, { id: `c${contacts.size}`, email: body.email, unsubscribed: false, in: new Set() }); return send({ id: "c" }, 201); }
  if (path === "/emails" || path === "/broadcasts") return send({ id: "m" });
  send({ message: `unexpected ${m} ${path}` }, 500);
});
before(async () => {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  Object.assign(process.env, { RESEND_API_KEY: "test", RESEND_API_URL: base });
});
after(() => server.close());

function folder(listings: unknown[] = [], state = {}) {
  const dir = mkdtempSync(join(tmpdir(), "fh-"));
  writeFileSync(join(dir, "listings.json"), JSON.stringify(listings));
  writeFileSync(join(dir, "skipped.json"), "[]");
  writeFileSync(join(dir, "state.json"), JSON.stringify({ rates: RATES, lastSearch: null, lastWeekly: null, lastAlert: null, ...state }));
  return { dir, read: (n: string) => JSON.parse(readFileSync(join(dir, n), "utf8")) };
}
const script = (name: string, dir: string, env = {}) => run(process.execPath, [`scripts/${name}.ts`], { env: { ...process.env, DATA_DIR: dir, GITHUB_API_URL: base, GITHUB_TOKEN: "t", GITHUB_REPOSITORY: "me/site", GITHUB_REPOSITORY_OWNER: "me", ...env } });
const listing = (o: object) => cleanListing({ name: "Alpha Hack", host: "Google", url: "https://example.com/a", deadline: addDays(today, 5), prize: { cur: "USD", lo: 50000 }, ...o }, today)!;

test("sign up: email, signed link, then on the list; expired and altered links fail", async () => {
  const mail = await import("../lib/mail.ts");
  log = [];
  await mail.sendConfirm("a@b.com", true, true);
  const sent = log.find((l) => l.path === "/emails")!.body;
  const token = new URL(sent.text.match(/https:\S+/)[0]).searchParams.get("t")!;
  assert.equal(contacts.size, 0); // nothing is stored before the person confirms
  assert.equal(mail.readToken(token + "x"), null);
  assert.equal(mail.readToken(token, Date.now() + 8 * 864e5), null);
  await mail.joinLists(mail.readToken(token)!);
  await mail.joinLists(mail.readToken(token)!); // pressing twice is harmless
  await mail.joinLists({ email: "c@d.com", weekly: true, big: false });
  assert.equal(await mail.countPeople(), 2);
  contacts.get("c@d.com")!.unsubscribed = true;
  assert.equal(await mail.countPeople(), 1);
  assert.equal(segments.length, 2);
  for (const bad of ["x", "a@b", "a b@c.com", "a@b.com/../x", "a@b.com,c@d.com"]) assert.equal(mail.cleanEmail(bad), null, bad);
});
test("closing a checklist adds the ticked one, remembers the other and sends one alert", async () => {
  const f = folder([listing({ name: "Already Here", url: "https://example.com/z" })]);
  const body = reviewBody([listing({}), listing({ name: "Beta", url: "https://example.com/b" })], RATES, "").replace("- [ ] **Alpha", "- [x] **Alpha").replace("  - [ ] Also", "  - [x] Also");
  const event = join(f.dir, "event.json"), reply = join(f.dir, "reply.md");
  const close = (b: string, labels = [{ name: "to-review" }]) => writeFileSync(event, JSON.stringify({ issue: { state: "closed", labels, body: b } }));
  const env = { GITHUB_EVENT_PATH: event, REPLY_FILE: reply };
  close(body); log = [];
  await script("approve", f.dir, env);
  assert.deepEqual(f.read("listings.json").map((l: any) => [l.name, l.added]), [["Already Here", undefined], ["Alpha Hack", today]]);
  assert.deepEqual(f.read("skipped.json").map((l: any) => l.name), ["Beta"]);
  const alerts = () => log.filter((l) => l.path === "/broadcasts");
  assert.equal(alerts().length, 1);
  assert.ok(alerts()[0].body.html.includes("{{{RESEND_UNSUBSCRIBE_URL}}}"));
  assert.match(readFileSync(reply, "utf8"), /Added 1: Alpha Hack.*[\s\S]*Sent an alert to 1 person/);
  // Another big one the same week is added, but not emailed.
  close(reviewBody([listing({ name: "Gamma", url: "https://example.com/g" })], RATES, "").replaceAll("- [ ]", "- [x]"));
  await script("approve", f.dir, env);
  assert.equal(f.read("listings.json").length, 3);
  assert.equal(alerts().length, 1);
  // Issues without the label are refused.
  close(body, []);
  await assert.rejects(script("approve", f.dir, env));
});
test("Monday email goes once a week", async () => {
  const f = folder([{ ...listing({}), added: today }, listing({ name: "Closing", url: "https://example.com/c" })]);
  log = [];
  await script("weekly", f.dir); await script("weekly", f.dir);
  const sent = log.filter((l) => l.path === "/broadcasts");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.subject, "1 new this week, 1 closing soon");
});
test("daily search opens a checklist with real finds only, and changes no listings", async () => {
  const f = folder();
  log = [];
  const { stdout } = await script("search", f.dir, { ANTHROPIC_API_KEY: "k", ANTHROPIC_API_URL: base });
  const issues = log.filter((l) => l.method === "POST" && l.path === "/repos/me/site/issues");
  const text = issues.map((i) => i.body.body).join("");
  assert.ok(text.includes("Brand New Agent Hack"), stdout);
  assert.ok(!text.includes("Made Up Hack"));
  assert.deepEqual(issues[0].body.labels, ["to-review"]);
  assert.deepEqual(f.read("listings.json"), []);
  assert.equal(f.read("state.json").lastSearch, today);
});

test("a visitor's suggestion is emailed to the owner, and only when that is set up", async () => {
  const { ownerReady, sendSuggestion } = await import("../lib/mail.ts");
  delete process.env.OWNER_EMAIL;
  assert.equal(ownerReady(), false);
  process.env.OWNER_EMAIL = "owner@example.com";
  assert.equal(ownerReady(), true);
  log = [];
  await sendSuggestion(cleanListing({ name: "A <b>bold</b> hack", url: "https://bold.example/x", type: "hackathon", note: "<script>hi" }, today)!);
  const mail = log.find((l) => l.path === "/emails")!.body;
  assert.deepEqual(mail.to, ["owner@example.com"]);
  assert.match(mail.text, /https:\/\/bold\.example\/x/);
  assert.ok(!mail.html.includes("<script>") && !mail.html.includes("<b>bold"));
});
