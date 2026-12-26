# Find Hackathons

The website at [findhackathons.xyz](https://findhackathons.xyz): hackathons, ML contests and startup grants in one list.

There is no database. The whole list is one file, `data/listings.json`, and the site rebuilds whenever it changes.

## How it runs

1. **You add and remove listings yourself,** by ticking rows in the Google Sheet and asking Claude to refresh the site, or by editing `data/listings.json`. Nothing searches the web on its own.
2. **Suggestions from visitors** are emailed to you. Nothing goes on the site until you add it.
3. **The newsletter is on Substack:** [findhackathons.substack.com](https://findhackathons.substack.com/). Ask Claude for this week's text, or run `npm run weekly`, then paste it in and send.
4. **Every Monday** the dollar exchange rates update by themselves.

## Pages for search engines

`lib/pages.ts` holds the pages people can land on from a search, such as `/hackathons-in-india`. Each is the same list with some filters already chosen. Add a line there to make another one; the footer links and the sitemap follow by themselves.

## Setting it up

### 1. Put the site online (Vercel)

In the Vercel project for this repository:

- **Settings > Build and Deployment > Root Directory:** clear it. The old site lived in `frontend`; this one is at the top level.
- **Settings > Environment Variables:** delete `BACKEND_URL`. Add the ones below as you get them, then redeploy.
- **Settings > Domains:** add `findhackathons.xyz`.

The list, filters, sorting and calendar work with no keys at all. Each step below switches on one more thing.

### 2. Suggestions from visitors

The "Add a hackathon" form stays hidden until both of these are saved in **Vercel** (environment variables) and the site is redeployed:

1. `RESEND_API_KEY`: make a free account at [resend.com](https://resend.com) and create a key with **sending access**. No domain or DNS setup is needed.
2. `OWNER_EMAIL`: the same address you used for the Resend account. Don't write it in this repository, because it is public.

To send to a different address, verify a domain in Resend and set `MAIL_FROM` to an address on it.

### 3. View counters (GoatCounter)

1. Make a free account at [goatcounter.com](https://www.goatcounter.com) and pick a code, such as `findhackathons`.
2. In its settings, turn on **Allow adding visitor counts on your website**.
3. Save the code in Vercel as `NEXT_PUBLIC_GOATCOUNTER` and redeploy.

Counts can lag by a few hours.

### 4. Check it

Send in a test suggestion. It should reach your inbox within a minute or two.

## Everyday jobs

| Job | How |
| --- | --- |
| Fix or remove a listing | Edit its line in `data/listings.json` on GitHub |
| Block a whole website | Add it to `BLOCKED` in `lib/listings.ts`, and delete its listings |
| Allow something you skipped | Delete its line in `data/skipped.json` |
| Search the web once | Actions > Search for new listings > Run workflow. It opens a checklist under Issues: tick what you want and press Close issue. Checks ML Contests only, unless you add an `ANTHROPIC_API_KEY` secret |
| Look at subscribers | Your Substack dashboard |

## On your own computer

Needs Node 22.18 or newer.

```bash
npm install
npm run dev               # the site, at http://localhost:3000
npm test                  # all checks; sends nothing
npm run search -- --dry   # prints finds without opening a checklist
npm run weekly            # prints the newsletter text for Substack
```

## Where things are

| Folder | What's in it |
| --- | --- |
| `data/` | The listings, the skipped ones, and exchange rates |
| `app/` | The pages and forms |
| `lib/` | Filters, prizes, calendar, suggestions, the checklist and the search |
| `scripts/` | The search, approval, newsletter text and dollar rates |
| `.github/workflows/` | When those run |
