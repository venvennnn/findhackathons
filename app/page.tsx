import { LISTINGS, RATES } from "@/lib/data.ts";
import { isOpen, todayInIndia } from "@/lib/listings.ts";
import { getCounts } from "@/lib/counts.ts";
import { ownerReady } from "@/lib/mail.ts";
import { SITE_HOST, SITE_NAME, SITE_URL } from "@/lib/site.ts";
import Directory from "./directory.tsx";

export const revalidate = 3600; // "days left" and the counters refresh every hour

// Tells Google the site's name, so results say "Find Hackathons" and not the address.
const SITE_DATA = JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, alternateName: SITE_HOST, url: `${SITE_URL}/` });

export default async function Home() {
  const today = todayInIndia();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_DATA }} />
      <Directory listings={LISTINGS.filter((l) => isOpen(l, today))} rates={RATES} today={today} counts={await getCounts()} canSuggest={ownerReady()} />
    </>
  );
}
