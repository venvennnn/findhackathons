import { LISTINGS, RATES } from "@/lib/data.ts";
import { isOpen, todayInIndia } from "@/lib/listings.ts";
import { getCounts } from "@/lib/counts.ts";
import { ownerReady } from "@/lib/mail.ts";
import { DESCRIPTION, SITE_NAME, SITE_URL, TITLE, pageMeta } from "@/lib/site.ts";
import Directory from "./directory.tsx";
import JsonLd from "./json-ld.tsx";

export const metadata = pageMeta(TITLE, DESCRIPTION, "/");
export const revalidate = 3600; // "days left" and the counters refresh every hour

export default async function Home() {
  const today = todayInIndia();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: `${SITE_URL}/`, description: DESCRIPTION }} />
      <Directory listings={LISTINGS.filter((l) => isOpen(l, today))} rates={RATES} today={today} counts={await getCounts()} canSuggest={ownerReady()} />
    </>
  );
}
