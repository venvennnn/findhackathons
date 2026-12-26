import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LISTINGS, RATES } from "@/lib/data.ts";
import { isOpen, todayInIndia } from "@/lib/listings.ts";
import { getCounts } from "@/lib/counts.ts";
import { ownerReady } from "@/lib/mail.ts";
import { LIST_PAGES } from "@/lib/pages.ts";
import { SITE_NAME, SITE_URL, pageMeta } from "@/lib/site.ts";
import Directory from "../directory.tsx";
import JsonLd from "../json-ld.tsx";

export const revalidate = 3600;
export const dynamicParams = false; // any other address is a normal "not found"

type Props = { params: Promise<{ list: string }> };
const find = async (params: Props["params"]) => {
  const { list } = await params;
  return LIST_PAGES.find((p) => p.slug === list) ?? notFound();
};
export const generateStaticParams = () => LIST_PAGES.map((p) => ({ list: p.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params);
  return pageMeta(p.title, p.description, `/${p.slug}`);
}

export default async function List({ params }: Props) {
  const p = await find(params);
  const today = todayInIndia();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: p.name, item: `${SITE_URL}/${p.slug}` },
      ] }} />
      <Directory page={p} listings={LISTINGS.filter((l) => isOpen(l, today))} rates={RATES} today={today} counts={await getCounts()} canSuggest={ownerReady()} />
    </>
  );
}
