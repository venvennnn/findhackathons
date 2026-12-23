import { LISTINGS, RATES } from "@/lib/data.ts";
import { isOpen, todayInIndia } from "@/lib/listings.ts";
import { getCounts } from "@/lib/counts.ts";
import { ownerReady } from "@/lib/mail.ts";
import Directory from "./directory.tsx";

export const revalidate = 3600; // "days left" and the counters refresh every hour

export default async function Home() {
  const today = todayInIndia();
  return <Directory listings={LISTINGS.filter((l) => isOpen(l, today))} rates={RATES} today={today} counts={await getCounts()} canSuggest={ownerReady()} />;
}
