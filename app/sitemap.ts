import { PAGES } from "@/lib/pages.ts";
import { SITE_URL } from "@/lib/site.ts";
// The site is rebuilt whenever a listing changes, so the build time is when the pages last changed.
export default function sitemap() {
  return ["/", ...PAGES.map((p) => `/${p.slug}`)].map((path) => ({ url: SITE_URL + path, lastModified: new Date() }));
}
