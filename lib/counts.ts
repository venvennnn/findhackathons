import { countPeople, mailReady } from "./mail.ts";
import { addDays, todayInIndia } from "./listings.ts";

export const SHOW_LIST_FROM = 100; // the mailing list counter stays hidden until this many people have joined
export type Count = { label: string; n: number };

async function views(code: string, start?: string): Promise<number | null> {
  try {
    const res = await fetch(`https://${code}.goatcounter.com/counter/TOTAL.json${start ? `?start=${start}` : ""}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) } as RequestInit);
    if (res.status === 404) return 0; // nobody has visited yet
    if (!res.ok) return null;
    return Number(String((await res.json()).count).replace(/\D/g, ""));
  } catch { return null; }
}
/** Real numbers only: a counter that can't be read is left out. */
export async function getCounts(): Promise<Count[]> {
  const code = process.env.NEXT_PUBLIC_GOATCOUNTER;
  const [all, month, list] = await Promise.all([
    code ? views(code) : null,
    code ? views(code, addDays(todayInIndia(), -30)) : null,
    mailReady() ? countPeople().catch(() => null) : null,
  ]);
  const out: Count[] = [];
  if (all !== null) out.push({ label: "Views, all time", n: all });
  if (month !== null) out.push({ label: "Views, last 30 days", n: month });
  if (list !== null && list >= SHOW_LIST_FROM) out.push({ label: "People on the mailing list", n: list });
  return out;
}
