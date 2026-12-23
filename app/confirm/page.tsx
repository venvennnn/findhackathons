import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site.ts";
import ConfirmButton from "./button.tsx";
export const metadata: Metadata = { title: "Confirm your emails", robots: { index: false }, referrer: "no-referrer" };

export default async function Confirm({ searchParams }: { searchParams: Promise<{ t?: string | string[] }> }) {
  const { t } = await searchParams;
  return (
    <main className="wrap">
      <header className="top"><h1><Link href="/">{SITE_NAME}</Link></h1></header>
      <ConfirmButton token={typeof t === "string" ? t : ""} />
    </main>
  );
}
