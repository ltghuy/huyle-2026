import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { PLANT_MESSAGES as MESSAGES } from "@/server/plant/plant.schema";
import { receivedDates } from "@/server/plant/plant.service";
import { error, json } from "@/server/social/request";

// The signed-in learner's received tendings (feature 046, AC-015): added to the growth the
// browser counts from its own completed lessons.
export async function GET(request: Request) {
  const session = await requireUser(request);
  if ("response" in session) return session.response;
  try {
    return json({ received: await receivedDates(getDb(), session.user.id) }, 200);
  } catch (cause) {
    console.error("Plant read failed:", cause);
    return error(MESSAGES.unavailable, 503);
  }
}
