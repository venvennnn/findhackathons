# Find Hackathons

The website at [findhackathons.xyz](https://findhackathons.xyz): hackathons, ML contests and startup grants in one list.

There is no database. The whole list is one file, `data/listings.json`, and the site rebuilds whenever it changes.

## How it runs

1. **Every morning, about 8:15 am India time,** GitHub searches the web for new listings.
2. If it finds any, it opens a checklist under **Issues**, and GitHub emails you.
3. You **tick the ones you want and press Close issue**. They are on the site a few minutes later. The rest are remembered and won't be suggested again.
4. Suggestions from visitors arrive the same way.
5. **Every Monday, about 9 am,** subscribers get an email with what's new and what's closing.
6. For a big one (Rs 10 lakh or more in cash, or a very well-known host) the checklist has a second box, **Also email everyone who asked for big alerts**. At most one alert goes out in 7 days.

Only the repository's owner can approve: closing a checklist from another account does nothing.

## Setting it up

### 1. Put the site online (Vercel)

In the Vercel project for this repository:

- **Settings > Build and Deployment > Root Directory:** clear it. The old site lived in `frontend`; this one is at the top level.
- **Settings > Environment Variables:** delete `BACKEND_URL`. Add the ones below as you get them, then redeploy.
- **Settings > Domains:** add `findhackathons.xyz`.

The list, filters, sorting and calendar work with no keys at all. Each step below switches on one more thing.

### 2. Emails (Resend)

1. Make an account at [resend.com](https://resend.com) and add the domain `findhackathons.xyz`. Add the DNS records it shows you.
2. Create an API key with **full access**. It needs to manage contacts as well as send.
3. Save it as `RESEND_API_KEY` in **Vercel** (environment variables) and in **GitHub** (Settings > Secrets and variables > Actions > New repository secret).

Emails come from `hello@findhackathons.xyz`. To change that, set `MAIL_FROM` in both places (in GitHub it goes under **Variables**).

The free plan sends up to 100 confirmation emails a day. The weekly email and alerts use Resend's separate marketing allowance.

### 3. The web search (Claude)

1. Create an API key at [platform.claude.com](https://platform.claude.com) and set a monthly spending limit.
2. Save it in GitHub as the secret `ANTHROPIC_API_KEY`.

It runs up to 15 web searches a day. Without the key, only the [ML Contests](https://mlcontests.com) list is checked. To use another model, set the variable `SEARCH_MODEL`.

### 4. Suggestions from visitors (GitHub token)

1. In GitHub: **Settings (your account) > Developer settings > Fine-grained tokens > Generate new token**.
2. Give it access to **only this repository**, with **Issues: Read and write** and nothing else.
3. Save it in Vercel as `GITHUB_TOKEN`. Tokens expire, so note the date.

### 5. View counters (GoatCounter)

1. Make a free account at [goatcounter.com](https://www.goatcounter.com) and pick a code, such as `findhackathons`.
2. In its settings, turn on **Allow adding visitor counts on your website**.
3. Save the code in Vercel as `NEXT_PUBLIC_GOATCOUNTER` and redeploy.

Counts can lag by a few hours. The mailing list counter appears once 100 people have joined (`SHOW_LIST_FROM` in `lib/counts.ts`).

### 6. Check it

In GitHub, open **Actions > Daily search > Run workflow**. A checklist should appear under Issues within a few minutes.

## Everyday jobs

| Job | How |
| --- | --- |
| Fix or remove a listing | Edit its line in `data/listings.json` on GitHub |
| Block a whole website | Add it to `BLOCKED` in `lib/listings.ts`, and delete its listings |
| Allow something you skipped | Delete its line in `data/skipped.json` |
| Pause the daily search | Actions > Daily search > ... > Disable workflow |
| Look at subscribers | Resend > Audience |

## On your own computer

Needs Node 22.18 or newer.

```bash
npm install
npm run dev               # the site, at http://localhost:3000
npm test                  # all checks; sends nothing
npm run search -- --dry   # prints finds without opening a checklist
npm run weekly -- --dry   # prints the Monday email without sending it
```

## Where things are

| Folder | What's in it |
| --- | --- |
| `data/` | The listings, the skipped ones, and exchange rates |
| `app/` | The pages and forms |
| `lib/` | Filters, prizes, calendar, email, the checklist and the search |
| `scripts/` | The daily search, approval and Monday email |
| `.github/workflows/` | When those run |
