import { SITE_URL } from "@/lib/site.ts";
export default function robots() { return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${SITE_URL}/sitemap.xml` }; }
