import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { friendPlantQuerySchema, PLANT_MESSAGES as MESSAGES } from "@/server/plant/plant.schema";
import { friendPlant } from "@/server/plant/plant.service";
import { error, json } from "@/server/social/request";
import { SOCIAL_MESSAGES } from "@/server/social/social.schema";

// A friend's plant for the "Chăm cây" dialog (feature 046, AC-010, AC-012). `date` is the
// viewer's local date, to say whether they already tended it today.
export async function GET(request: Request) {
  const session = await requireUser(request);
  if ("response" in session) return session.response;
  const params = new URL(request.url).searchParams;
  const query = friendPlantQuerySchema.safeParse({ id: params.get("id"), date: params.get("date") });
  if (!query.success) return error(SOCIAL_MESSAGES.invalidBody, 422, query.error.issues);
  try {
    const result = await friendPlant(getDb(), session.user.id, query.data.id, query.data.date);
    if (!result.ok) return error(MESSAGES.notFriends, 403);
    return json(result.plant, 200);
  } catch (cause) {
    console.error("Friend plant read failed:", cause);
    return error(MESSAGES.unavailable, 503);
  }
}
