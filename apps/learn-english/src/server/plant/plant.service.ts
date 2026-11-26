import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "@/server/db";
import { accountProgress, friendships, plantTends } from "@/server/db/schema";
import { pruneNotifications, upsertNotification } from "@/server/social/notifications.service";
import type { FriendPlantResponse, TendState } from "./plant.schema";

// Friends tending each other's plant (feature 046). Like the friends service, each call is one
// read batch and at most one write batch: D1 has no interactive transactions, and the unique
// index on (tender, owner, date) makes a second tending on the same date a no-op.

const DAY_MS = 24 * 60 * 60 * 1000;
/** Most tendings one plant can have received in a lifetime of daily friends; a safety cap only. */
const RECEIVED_LIMIT = 20_000;

const isoDay = (epochMs: number) => new Date(epochMs).toISOString().slice(0, 10);

/** A learner's local date is never more than a day from the UTC date (UTC−12 to UTC+14). */
export function isPlausibleDate(date: string, now: number): boolean {
  return date >= isoDay(now - DAY_MS) && date <= isoDay(now + DAY_MS);
}

const friendsWith = (db: Db, me: string, other: string) =>
  db
    .select({ id: friendships.friendId })
    .from(friendships)
    .where(and(eq(friendships.userId, me), eq(friendships.friendId, other)))
    .limit(1);

const tendedOn = (db: Db, me: string, friend: string, date: string) =>
  db
    .select({ id: plantTends.id })
    .from(plantTends)
    .where(and(eq(plantTends.tenderId, me), eq(plantTends.ownerId, friend), eq(plantTends.date, date)))
    .limit(1);

/** Dates of every tending the learner received, oldest first (AC-015). */
export async function receivedDates(db: Db, me: string): Promise<string[]> {
  const rows = await db.select({ date: plantTends.date }).from(plantTends).where(eq(plantTends.ownerId, me)).orderBy(asc(plantTends.date)).limit(RECEIVED_LIMIT);
  return rows.map((row) => row.date);
}

export type FriendPlantResult = { ok: true; plant: FriendPlantResponse } | { ok: false; reason: "notFriends" };

/** A friend's plant for the "Chăm cây" dialog (AC-010, AC-012). */
export async function friendPlant(db: Db, me: string, friend: string, date: string): Promise<FriendPlantResult> {
  const [friends, progress, received, mine] = await db.batch([
    friendsWith(db, me, friend),
    db.select({ days: accountProgress.plantDays, lastDate: accountProgress.plantLastDate }).from(accountProgress).where(eq(accountProgress.userId, friend)).limit(1),
    db.select({ count: sql<number>`count(*)` }).from(plantTends).where(eq(plantTends.ownerId, friend)),
    tendedOn(db, me, friend, date),
  ]);
  if (friends.length === 0) return { ok: false, reason: "notFriends" };
  return {
    ok: true,
    plant: { days: progress[0]?.days ?? null, lastDate: progress[0]?.lastDate ?? null, received: received[0]?.count ?? 0, tendedToday: mine.length > 0 },
  };
}

export type TendResult = { ok: true; state: TendState } | { ok: false; reason: "notFriends" | "self" };

/**
 * Gives a friend's plant one day of growth on the tender's local `date` (AC-011, AC-012) and
 * tells the owner through the bell (AC-014). Points are charged by the browser: the server
 * can't read the learner's balance from the opaque progress blob.
 */
export async function tend(db: Db, me: string, friend: string, date: string, now: number): Promise<TendResult> {
  if (me === friend) return { ok: false, reason: "self" };
  const [friends, done] = await db.batch([friendsWith(db, me, friend), tendedOn(db, me, friend, date)]);
  if (friends.length === 0) return { ok: false, reason: "notFriends" };
  // Already tended (from another device or tab): nothing is written, so the bell isn't raised again.
  if (done.length > 0) return { ok: true, state: "already" };
  const [inserted] = await db.batch([
    db.insert(plantTends).values({ id: crypto.randomUUID(), tenderId: me, ownerId: friend, date, createdAt: now }).onConflictDoNothing().returning({ id: plantTends.id }),
    pruneNotifications(db, friend, now),
    upsertNotification(db, friend, "plant_tended", me, now),
  ]);
  return { ok: true, state: inserted.length > 0 ? "tended" : "already" };
}
