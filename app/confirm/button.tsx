"use client";
import Link from "next/link";
import { useState } from "react";

// A button rather than an automatic confirm: mail scanners open links, but they don't press buttons.
export default function ConfirmButton({ token }: { token: string }) {
  const [state, setState] = useState<"ready" | "busy" | "done">("ready");
  const [error, setError] = useState("");
  async function go() {
    setState("busy"); setError("");
    try {
      const r = await (await fetch("/api/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })).json();
      setState(r.ok ? "done" : "ready"); if (!r.ok) setError(r.message);
    } catch { setState("ready"); setError("That didn't go through. Check your connection and try again."); }
  }
  if (state === "done") return <div className="message" role="status"><h2>You&rsquo;re on the list</h2><p>To stop, use the unsubscribe link in any email.</p><p><Link href="/">See the full list</Link></p></div>;
  return (
    <div className="message">
      <h2>One last step</h2>
      <p>Press the button to start getting emails.</p>
      <button type="button" className="btn" disabled={state === "busy" || !token} onClick={go}>{state === "busy" ? "Confirming" : "Confirm"}</button>
      <p role="alert" className="error">{error || (token ? "" : "This link is incomplete. Open it again from your email.")}</p>
    </div>
  );
}
