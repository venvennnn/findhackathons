import { LISTINGS, RATES } from "@/lib/data.ts";
import { isOpen, todayInIndia } from "@/lib/listings.ts";
import { getCounts } from "@/lib/counts.ts";
import { ownerReady } from "@/lib/mail.ts";
import { ABOUT, NEWSLETTER, SITE_HOST, SITE_NAME, SITE_URL } from "@/lib/site.ts";
import Directory from "./directory.tsx";

export const revalidate = 3600; // "days left" and the counters refresh every hour

// Tells search engines and AI tools what this site is and who runs it, in a form they can read.
const HOME = `${SITE_URL}/`;
const SITE_DATA = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${HOME}#org`, name: SITE_NAME, url: HOME, logo: `${SITE_URL}/logo.png`, description: ABOUT, sameAs: [NEWSLETTER] },
    { "@type": "WebSite", "@id": `${HOME}#site`, name: SITE_NAME, alternateName: SITE_HOST, url: HOME, description: ABOUT, inLanguage: "en", publisher: { "@id": `${HOME}#org` } },
  ],
});

export default async function Home() {
  const today = todayInIndia();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_DATA }} />
      <Directory listings={LISTINGS.filter((l) => isOpen(l, today))} rates={RATES} today={today} counts={await getCounts()} canSuggest={ownerReady()} />
    </>
  );
}
