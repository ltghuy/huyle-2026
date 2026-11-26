import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { PLANT_MESSAGES as MESSAGES, tendBodySchema } from "@/server/plant/plant.schema";
import { isPlausibleDate, tend } from "@/server/plant/plant.service";
import { error, isThrottled, json, readBody } from "@/server/social/request";
import { SOCIAL_MESSAGES } from "@/server/social/social.schema";

// "Chăm cây" (feature 046, AC-011, AC-012, AC-014): one day of growth for a friend's plant,
// once per friend per the tender's local date. Throttled per IP with the friends routes.
export async function POST(request: Request) {
  const session = await requireUser(request);
  if ("response" in session) return session.response;
  const body = await readBody(request, tendBodySchema);
  if ("response" in body) return body.response;
  const now = Date.now();
  if (!isPlausibleDate(body.data.date, now)) return error(MESSAGES.badDate, 422);
  if (await isThrottled(request)) return error(SOCIAL_MESSAGES.throttled, 429);
  try {
    const result = await tend(getDb(), session.user.id, body.data.friendId, body.data.date, now);
    if (!result.ok) return error(MESSAGES.notFriends, 403);
    return json({ state: result.state }, 200);
  } catch (cause) {
    console.error("Tending failed:", cause);
    return error(MESSAGES.unavailable, 503);
  }
}
