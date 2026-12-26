import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { ABOUT, SITE_NAME, SITE_URL } from "@/lib/site.ts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}, ML Contests and Grants in One List`, template: `%s | ${SITE_NAME}` },
  description: ABOUT,
  alternates: { canonical: "/" },
  openGraph: { siteName: SITE_NAME, type: "website", url: "/" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#990000" };

export default function Layout({ children }: { children: ReactNode }) {
  const code = process.env.NEXT_PUBLIC_GOATCOUNTER;
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
        {code && <Script src="https://gc.zgo.at/count.js" data-goatcounter={`https://${code}.goatcounter.com/count`} strategy="afterInteractive" />}
      </body>
    </html>
  );
}
