import { localDate } from "@/learning/attendance";
import { TEND_PRICE } from "@/learning/plant";
import { pointsBalance } from "@/learning/points";
import { postTend } from "@/lib/plant-client";
import { SocialError } from "@/lib/social-client";
import { getAllAttendance } from "@/storage/attendance";
import { getAllExtraLessons } from "@/storage/extra-lessons";
import { getAllTends, putTend } from "@/storage/tends";

// Tending a friend's plant (feature 046, AC-011 to AC-013, AC-016). The server decides "once
// per friend per date"; this device then records the 50 points as spent. The record's id is
// per friend and date, so a tending another device already paid for is one charge after sync.

const FAILED = "Chưa chăm được cây. Bạn thử lại nhé.";

export const tendId = (friendId: string, date: string) => `${friendId}#${date}`;

export type TendOutcome = { status: "tended" | "already" | "not-enough" } | { status: "failed"; message: string };

/** What the dialog needs before the learner confirms: their points and whether they tended today. */
export async function tendOffer(friendId: string, timeZone: string, now: number) {
  const today = localDate(now, timeZone);
  const [attendance, extras, tends] = await Promise.all([getAllAttendance(), getAllExtraLessons(), getAllTends()]);
  return { today, balance: pointsBalance(attendance, extras, tends), tendedToday: tends.some((tend) => tend.id === tendId(friendId, today)) };
}

export async function tendFriendPlant(friendId: string, timeZone: string, now: number): Promise<TendOutcome> {
  const offer = await tendOffer(friendId, timeZone, now);
  if (offer.tendedToday) return { status: "already" };
  if (offer.balance < TEND_PRICE) return { status: "not-enough" };
  let state: "tended" | "already";
  try {
    ({ state } = await postTend(friendId, offer.today));
  } catch (error) {
    // Nothing is recorded, so no points are taken (edge case: tending fails).
    return { status: "failed", message: error instanceof SocialError ? error.message : FAILED };
  }
  // "already": another of the learner's devices tended it today; the same id keeps one charge.
  await putTend({ id: tendId(friendId, offer.today), friendId, date: offer.today, price: TEND_PRICE, at: now });
  return { status: state };
}
