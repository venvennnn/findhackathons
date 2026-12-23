import { joinLists, mailReady, readToken } from "@/lib/mail.ts";
import { readJson, reply, tooMany } from "@/lib/limit.ts";

export async function POST(req: Request) {
  const { token } = await readJson(req);
  if (!mailReady()) return reply("Email sign-up isn't switched on yet.", 503);
  if (tooMany(req, "confirm", 20)) return reply("Too many tries. Wait 10 minutes and try again.", 429);
  const ask = typeof token === "string" ? readToken(token) : null;
  if (!ask) return reply("This link has expired or is incomplete. Sign up again on the home page.", 400);
  try {
    await joinLists(ask);
    return reply("You're on the list.");
  } catch (e) {
    console.error("confirm", e);
    return reply("That didn't go through. Please press the button again in a minute.", 502);
  }
}
