import { LIST_PAGES } from "@/lib/pages.ts";
import { SITE_URL } from "@/lib/site.ts";
export default function sitemap() { return ["/", ...LIST_PAGES.map((p) => `/${p.slug}`)].map((path) => ({ url: SITE_URL + path, changeFrequency: "daily" as const })); }
