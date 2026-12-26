import type { Metadata } from "next";

// The site's own details. Change the address or repository here if either ever moves.
export const SITE_NAME = "Find Hackathons";
export const SITE_HOST = "findhackathons.xyz";
export const SITE_URL = `https://www.${SITE_HOST}`; // the address without www redirects here, so search engines must be given this one
export const REPO = "venvennnn/findhackathons";
export const NEWSLETTER = "https://findhackathons.substack.com/";
export const COFFEE = "https://buymeacoffee.com/thelastdatascientist";
export const TAGLINE = "Hackathons, ML contests and grants in one list for working professionals";
export const TITLE = "Find Hackathons, ML Contests and Startup Grants";
export const DESCRIPTION = "Open hackathons, ML contests and startup grants, with deadlines, prizes in US dollars, and filters for India, topic and working professionals.";

/** What search results and shared links show for one page. Titles over about 60 letters get cut off. */
export function pageMeta(title: string, description: string, path: string): Metadata {
  return {
    title, description, alternates: { canonical: path },
    openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US", url: path, title, description, images: [{ url: "/share.png", width: 1200, height: 630, alt: `${SITE_NAME}: ${TAGLINE}` }] },
    twitter: { card: "summary_large_image", title, description },
  };
}
