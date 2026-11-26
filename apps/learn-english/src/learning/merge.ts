import type { LearnerState, SnapshotData, SnapshotMeta } from "./snapshot";
import type { Attempt, Attendance, ClaimStatus, DailyLesson, ExtraLesson, Profile, StoredCard, StoredClaim, Tend } from "./types";

function byKey<T>(rows: readonly T[], key: (row: T) => string): Map<string, T> {
  return new Map(rows.map((row) => [key(row), row]));
}

/** Union by key; `pick(local, remote)` decides when both sides have a row. */
function unionBy<T>(local: readonly T[], remote: readonly T[], key: (row: T) => string, pick: (a: T, b: T) => T): T[] {
  const merged = byKey(local, key);
  for (const row of remote) {
    const mine = merged.get(key(row));
    merged.set(key(row), mine === undefined ? row : pick(mine, row));
  }
  return [...merged.values()];
}

/** Later `last_review` wins; tie: more `reps`, then later `updatedAt`; full tie keeps local. */
function pickCard(local: StoredCard, remote: StoredCard): StoredCard {
  const order =
    (remote.last_review ?? -Infinity) - (local.last_review ?? -Infinity) ||
    remote.reps - local.reps ||
    remote.updatedAt - local.updatedAt;
  return order > 0 ? remote : local;
}

/** The first award stands (earlier `at`, tie keeps local); points are never added up. */
function pickAttendance(local: Attendance, remote: Attendance): Attendance {
  return remote.at < local.at ? remote : local;
}

/** Completed wins (the earlier completion if both); else the further position, then later `updatedAt`. */
function pickLesson<T extends Pick<DailyLesson, "position" | "completedAt" | "updatedAt">>(local: T, remote: T): T {
  if (local.completedAt !== undefined || remote.completedAt !== undefined) {
    if (remote.completedAt === undefined) return local;
    if (local.completedAt === undefined) return remote;
    return remote.completedAt < local.completedAt ? remote : local;
  }
  const order =
    remote.position.part - local.position.part ||
    remote.position.index - local.position.index ||
    remote.updatedAt - local.updatedAt;
  return order > 0 ? remote : local;
}

/** Progress as for daily lessons; a plan trimmed from an old snapshot never replaces the full one. */
function pickExtraLesson(local: ExtraLesson, remote: ExtraLesson): ExtraLesson {
  const picked = pickLesson(local, remote);
  const other = picked === local ? remote : local;
  return picked.plan.length === 0 && other.plan.length > 0 ? { ...picked, plan: other.plan } : picked;
}

// How far along a claim is. Approved and dropped are both final answers from
// the owner, so they rank the same.
const CLAIM_RANK: Record<ClaimStatus, number> = { unsent: 0, pending: 1, approved: 2, dropped: 2, rejected: 3, shown: 4 };

/** The further status wins; tie: later `updatedAt`; full tie keeps local. */
function pickClaim(local: StoredClaim, remote: StoredClaim): StoredClaim {
  const order = CLAIM_RANK[remote.status] - CLAIM_RANK[local.status] || remote.updatedAt - local.updatedAt;
  return order > 0 ? remote : local;
}

/**
 * Last writer wins per field by `fieldUpdatedAt`; a field without a timestamp
 * loses to one with, and ties keep local. `deviceId`, `sync` and `account`
 * (this device's link and bookkeeping) always stay local.
 */
function mergeProfile(local: Profile, remote: SnapshotMeta): Profile {
  const merged: Record<string, unknown> = { ...local };
  const stamps: Profile["fieldUpdatedAt"] = { ...local.fieldUpdatedAt };
  const keys = new Set([...Object.keys(local), ...Object.keys(remote)]) as Set<keyof Profile>;
  for (const key of keys) {
    if (key === "deviceId" || key === "sync" || key === "account" || key === "fieldUpdatedAt") continue;
    const remoteAt = remote.fieldUpdatedAt[key];
    const localAt = local.fieldUpdatedAt[key];
    if (remoteAt !== undefined && (localAt === undefined || remoteAt > localAt)) {
      const value = remote[key as keyof SnapshotMeta];
      if (value === undefined) delete merged[key];
      else merged[key] = value;
      stamps[key] = remoteAt;
    }
  }
  return { ...(merged as unknown as Profile), deviceId: local.deviceId, fieldUpdatedAt: stamps };
}

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Two-way merge of this device's state with a remote snapshot's data (sync). */
export function mergeSnapshots(local: LearnerState, remote: SnapshotData): LearnerState {
  return {
    profile: mergeProfile(local.profile, remote.meta),
    cards: unionBy(local.cards, remote.cards, (card) => card.itemId, pickCard).sort((a, b) =>
      compareText(a.itemId, b.itemId),
    ),
    attendance: unionBy(local.attendance, remote.attendance, (row) => row.date, pickAttendance).sort((a, b) =>
      compareText(a.date, b.date),
    ),
    lessons: unionBy(local.lessons, remote.lessons, (lesson) => lesson.date, pickLesson).sort((a, b) =>
      compareText(a.date, b.date),
    ),
    // Every purchase from every device is kept (feature 013): ids never collide across devices.
    extraLessons: unionBy<ExtraLesson>(local.extraLessons, remote.extraLessons, (extra) => extra.id, pickExtraLesson).sort((a, b) =>
      compareText(a.id, b.id),
    ),
    claims: unionBy<StoredClaim>(local.claims, remote.claims, (claim) => claim.id, pickClaim).sort((a, b) =>
      compareText(a.id, b.id),
    ),
    // One tending per friend per date (feature 046): the same id from two devices is one charge.
    tends: unionBy<Tend>(local.tends, remote.tends, (tend) => tend.id, (mine, theirs) => (mine.at <= theirs.at ? mine : theirs)).sort((a, b) =>
      compareText(a.id, b.id),
    ),
    attempts: unionBy<Attempt>(local.attempts, remote.attempts, (attempt) => attempt.id, (mine) => mine).sort(
      (a, b) => a.at - b.at || compareText(a.id, b.id),
    ),
  };
}
