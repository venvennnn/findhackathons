import { ImageResponse } from "next/og";
// The same magnifying glass as icon.svg, for phone home screens.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#990000" }}>
      <svg width="180" height="180" viewBox="0 0 32 32"><circle cx="14" cy="14" r="7" fill="none" stroke="#ffcc33" strokeWidth="4" /><path d="M19 19l8 8" stroke="#ffcc33" strokeWidth="5" /></svg>
    </div>, size);
}
