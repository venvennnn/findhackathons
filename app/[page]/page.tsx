import type { Metadata } from "next";
import { LISTINGS, RATES } from "@/lib/data.ts";
import { isOpen, matches, todayInIndia } from "@/lib/listings.ts";
import { getCounts } from "@/lib/counts.ts";
import { ownerReady } from "@/lib/mail.ts";
import { PAGES, pagePicks } from "@/lib/pages.ts";
import { SITE_NAME } from "@/lib/site.ts";
import Directory from "../directory.tsx";

export const revalidate = 3600;
export const dynamicParams = false; // any other address is a normal "not found"
export const generateStaticParams = () => PAGES.map((p) => ({ page: p.slug }));

type Props = { params: Promise<{ page: string }> };
async function load({ params }: Props) {
  const { page: slug } = await params;
  const page = PAGES.find((p) => p.slug === slug)!;
  const today = todayInIndia();
  const listings = LISTINGS.filter((l) => isOpen(l, today));
  const start = pagePicks(page);
  return { page, today, listings, start, about: page.about(listings.filter((l) => matches(l, start)).length) };
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { page, about } = await load(props);
  const url = `/${page.slug}`;
  return { title: `${page.title} Open Now`, description: about, alternates: { canonical: url }, openGraph: { siteName: SITE_NAME, type: "website", url, images: "/opengraph-image.png" } };
}
export default async function ListPage(props: Props) {
  const { page, today, listings, start, about } = await load(props);
  return <Directory listings={listings} rates={RATES} today={today} counts={await getCounts()} canSuggest={ownerReady()} start={start} title={page.title} about={about} />;
}
