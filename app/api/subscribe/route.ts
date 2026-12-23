import { cleanEmail, mailReady, sendConfirm } from "@/lib/mail.ts";
import { readJson, reply, tooMany } from "@/lib/limit.ts";

export async function POST(req: Request) {
  const b = await readJson(req);
  if (b.website) return reply("Check your inbox."); // hidden box that only bots fill in
  const email = cleanEmail(b.email);
  if (!email) return reply("Enter a full email address.", 400);
  if (b.weekly !== true && b.big !== true) return reply("Tick at least one kind of email.", 400);
  if (!mailReady()) return reply("Email sign-up isn't switched on yet. Please try again another day.", 503);
  if (tooMany(req, "subscribe")) return reply("Too many tries. Wait 10 minutes and try again.", 429);
  try {
    await sendConfirm(email, b.weekly === true, b.big === true);
    return reply("Check your inbox.");
  } catch (e) {
    console.error("subscribe", e);
    return reply("The email couldn't be sent. Please try again later.", 502);
  }
}
