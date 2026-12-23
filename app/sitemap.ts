import { SITE_URL } from "@/lib/site.ts";
export default function sitemap() { return [{ url: SITE_URL, changeFrequency: "daily" as const }]; }
