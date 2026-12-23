import { REPO } from "./site.ts";
const API = process.env.GITHUB_API_URL || "https://api.github.com";
export async function github(method: string, path: string, body?: unknown) {
  const res = await fetch(`${API}/repos/${process.env.GITHUB_REPOSITORY || REPO}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "findhackathons", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}
