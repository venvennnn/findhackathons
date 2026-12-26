import { ImageResponse } from "next/og";
import { SITE_NAME, TAGLINE } from "@/lib/site.ts";
// The picture shown when someone shares a link to the site.
export const dynamic = "force-static";
export function GET() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#fffbe6", borderTop: "28px solid #990000", borderBottom: "28px solid #ffcc33" }}>
      <div style={{ fontSize: 124, letterSpacing: -4, color: "#990000" }}>{SITE_NAME}</div>
      <div style={{ fontSize: 44, marginTop: 24, color: "#000" }}>{TAGLINE}</div>
    </div>, { width: 1200, height: 630 });
}
