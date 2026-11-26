import { z } from "zod";
import { localDate, streaks } from "./attendance";
import { hardWords } from "./hard-words";
import { NAME_MAX_LENGTH } from "./name";
import { pointsBalance } from "./points";
import {
  CLAIM_SOURCES,
  CLAIM_STATUSES,
  EXERCISE_KINDS,
  LEVELS,
  type Attempt,
  type Attendance,
  type DailyLesson,
  type ExtraLesson,
  type Profile,
  type StoredCard,
  type StoredClaim,
  type Tend,
} from "./types";

export const SNAPSHOT_APP = "learn-english";
/**
 * 2 (feature 008): cards can be `forms:` (an irregular verb's forms). A
 * version 1 file has none, so it upgrades unchanged; an app that only knows
 * version 1 refuses version 2 as "newer-version" instead of dropping cards.
 * 3 (feature 013): `extraLessons`, the lessons bought with points. A version 2
 * file upgrades with none.
 * 4 (feature 016): `claims`, translate answers the learner claimed are
 * correct. A version 3 file upgrades with none.
 * 5 (feature 046): `tends`, points spent tending friends' plants. A version 4
 * file upgrades with none.
 */
export const SNAPSHOT_VERSION = 5;

const DAY_MS = 24 * 60 * 60 * 1000;
const LESSON_DAYS = 14;
const ATTEMPT_DAYS = 30;
const OLD_ATTEMPTS_PER_ITEM = 8;
const SHOWN_CLAIM_DAYS = 30;

/** Everything the learner stores in this browser. */
export interface LearnerState {
  profile: Profile;
  cards: StoredCard[];
  attendance: Attendance[];
  lessons: DailyLesson[];
  extraLessons: ExtraLesson[];
  claims: StoredClaim[];
  tends: Tend[];
  attempts: Attempt[];
}

/**
 * The profile as it leaves the device. The per-browser id and the sync state
 * stay behind: the sync code works like a password, and `rev`/`dirty` describe
 * this device only.
 */
export type SnapshotMeta = Omit<Profile, "deviceId" | "sync" | "account">;

export interface SnapshotData {
  meta: SnapshotMeta;
  cards: StoredCard[];
  attendance: Attendance[];
  lessons: DailyLesson[];
  extraLessons: ExtraLesson[];
  claims: StoredClaim[];
  tends: Tend[];
  attempts: Attempt[];
}

export interface Snapshot {
  app: typeof SNAPSHOT_APP;
  version: typeof SNAPSHOT_VERSION;
  exportedAt: number;
  summary: { wordsLearned: number; points: number; streak: number };
  data: SnapshotData;
}

const PROFILE_KEYS = [
  "displayName",
  "level",
  "placement",
  "placementResult",
  "tourSeen",
  "createdAt",
  "timeZone",
  "lastBackupAt",
  "sync",
  "statsOptOut",
  "leaderboard",
  "vocabSet",
  "deviceId",
  "schemaVersion",
  "fieldUpdatedAt",
] as const satisfies readonly (keyof Profile)[];

const time = z.number().finite();
const count = z.number().int().nonnegative();
const level = z.enum(LEVELS);

const cardItemId = z.union([z.templateLiteral(["word:", z.string()]), z.templateLiteral(["grammar:", z.string()]), z.templateLiteral(["forms:", z.string()])]);

const cardSchema = z.object({
  itemId: cardItemId,
  due: time,
  stability: z.number(),
  difficulty: z.number(),
  elapsed_days: z.number(),
  scheduled_days: z.number(),
  learning_steps: z.number(),
  reps: count,
  lapses: count,
  state: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  last_review: time.optional(),
  addedAt: time,
  updatedAt: time,
}) satisfies z.ZodType<StoredCard>;

const attemptSchema = z.object({
  id: z.string().min(1),
  itemId: z.string().min(1),
  at: time,
  correct: z.boolean(),
  ms: z.number().nonnegative(),
  hinted: z.boolean(),
  typo: z.boolean(),
  selfMarked: z.boolean(),
  exercise: z.enum(EXERCISE_KINDS),
  context: z.enum(["lesson", "review", "exercise", "placement"]),
  rating: z.enum(["again", "hard", "good"]),
}) satisfies z.ZodType<Attempt>;

const localDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const planSchema = z.array(
  z.object({
    kind: z.enum(["review", "new-words", "grammar", "sentences", "writing"]),
    exercises: z.array(z.object({ kind: z.enum(EXERCISE_KINDS), itemIds: z.array(z.string()), seed: z.number() })),
  }),
);

const lessonSchema = z.object({
  date: localDateSchema,
  contentVersion: count,
  plan: planSchema,
  position: z.object({ part: count, index: count }),
  completedAt: time.optional(),
  updatedAt: time,
}) satisfies z.ZodType<DailyLesson>;

const extraLessonSchema = z.object({
  id: z.string().min(1).max(64),
  date: localDateSchema,
  price: count,
  purchasedAt: time,
  contentVersion: count,
  plan: planSchema,
  position: z.object({ part: count, index: count }),
  completedAt: time.optional(),
  updatedAt: time,
}) satisfies z.ZodType<ExtraLesson>;

const claimSchema = z.object({
  id: z.string().min(1).max(64),
  sentenceId: z.string().min(1),
  answer: z.string(),
  expected: z.string(),
  vi: z.string(),
  related: z.array(cardItemId),
  createdAt: time,
  sentAt: time.optional(),
  checkedAt: time.optional(),
  status: z.enum(CLAIM_STATUSES),
  explanationVi: z.string().optional(),
  source: z.enum(CLAIM_SOURCES).optional(),
  aiExplanationVi: z.string().optional(),
  updatedAt: time,
}) satisfies z.ZodType<StoredClaim>;

const attendanceSchema = z.object({
  date: localDateSchema,
  points: count,
  bonus: count,
  at: time,
}) satisfies z.ZodType<Attendance>;

const tendSchema = z.object({
  id: z.string().min(1).max(200),
  friendId: z.string().min(1).max(100),
  date: localDateSchema,
  price: count,
  at: time,
}) satisfies z.ZodType<Tend>;

// Unknown keys (deviceId and sync included) are stripped by z.object.
const metaSchema = z.object({
  // Code units, not characters: a name of 40 characters can be longer in UTF-16.
  displayName: z.string().trim().min(1).max(NAME_MAX_LENGTH * 2).optional(),
  level,
  placement: z.enum(["pending", "skipped", "done"]),
  placementResult: level.optional(),
  tourSeen: z.boolean(),
  createdAt: time,
  timeZone: z.string().min(1),
  lastBackupAt: time.optional(),
  statsOptOut: z.boolean(),
  leaderboard: z
    .discriminatedUnion("status", [
      z.object({ status: z.literal("declined") }),
      z.object({ status: z.literal("joined"), id: z.uuid(), token: z.string().regex(/^[A-Za-z0-9_-]{43}$/), name: z.string().min(1).max(NAME_MAX_LENGTH * 2) }),
    ])
    .optional(),
  vocabSet: z.string().regex(/^set:[a-z0-9][a-z0-9-]*$/).optional(),
  schemaVersion: count,
  fieldUpdatedAt: z.partialRecord(z.enum(PROFILE_KEYS), time),
}) satisfies z.ZodType<SnapshotMeta>;

export const snapshotSchema = z.object({
  app: z.literal(SNAPSHOT_APP),
  version: z.literal(SNAPSHOT_VERSION),
  exportedAt: time,
  summary: z.object({ wordsLearned: count, points: count, streak: count }),
  data: z.object({
    meta: metaSchema,
    cards: z.array(cardSchema),
    attendance: z.array(attendanceSchema),
    lessons: z.array(lessonSchema),
    extraLessons: z.array(extraLessonSchema),
    claims: z.array(claimSchema),
    tends: z.array(tendSchema),
    attempts: z.array(attemptSchema),
  }),
}) satisfies z.ZodType<Snapshot>;

/** The profile without the device-only fields (`deviceId`, `sync`, `account`). */
export function toSnapshotMeta(profile: Profile): SnapshotMeta {
  const meta: Partial<Profile> = { ...profile, fieldUpdatedAt: { ...profile.fieldUpdatedAt } };
  delete meta.deviceId;
  delete meta.sync;
  delete meta.account;
  delete meta.fieldUpdatedAt!.deviceId;
  delete meta.fieldUpdatedAt!.sync;
  // `account` isn't in PROFILE_KEYS: a stamp for it would make older tabs reject the snapshot.
  delete meta.fieldUpdatedAt!.account;
  return meta as SnapshotMeta;
}

// Four decimals are far below what changes a schedule, and keep a heavy
// profile's gzipped snapshot well under the 1 MB sync limit.
const round4 = (value: number) => Math.round(value * 1e4) / 1e4;

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS).toISOString().slice(0, 10);
}

/** All attempts from the last 30 days, plus the latest 8 per item before that. */
function trimAttempts(attempts: readonly Attempt[], now: number): Attempt[] {
  const cutoff = now - ATTEMPT_DAYS * DAY_MS;
  const olderByItem = new Map<string, Attempt[]>();
  const kept: Attempt[] = [];
  for (const attempt of attempts) {
    if (attempt.at >= cutoff) kept.push(attempt);
    else {
      const older = olderByItem.get(attempt.itemId);
      if (older) older.push(attempt);
      else olderByItem.set(attempt.itemId, [attempt]);
    }
  }
  for (const older of olderByItem.values()) {
    kept.push(...older.sort((a, b) => a.at - b.at).slice(-OLD_ATTEMPTS_PER_ITEM));
  }
  return kept.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
}

/**
 * Claims still in play: approved and dropped ones are finished, and a shown
 * rejection is kept for 30 days so another device doesn't show it again.
 */
function trimClaims(claims: readonly StoredClaim[], now: number): StoredClaim[] {
  const cutoff = now - SHOWN_CLAIM_DAYS * DAY_MS;
  return claims.filter((claim) => {
    if (claim.status === "approved" || claim.status === "dropped") return false;
    return claim.status !== "shown" || claim.updatedAt >= cutoff;
  });
}

/** `points` is what the learner has now: earned minus spent, never shown below 0. */
export function summarize(data: Pick<SnapshotData, "cards" | "attendance" | "extraLessons" | "tends">, today: string): Snapshot["summary"] {
  return {
    wordsLearned: data.cards.filter((card) => card.itemId.startsWith("word:")).length,
    points: Math.max(0, pointsBalance(data.attendance, data.extraLessons, data.tends)),
    streak: streaks(
      data.attendance.map((row) => row.date),
      today,
    ).current,
  };
}

/** What a learner's progress amounts to, for the message after it moves into an account (feature 022, AC-014). */
export type ProgressSummary = Snapshot["summary"] & {
  grammarLearned: number;
  hardWords: number;
};

export function progressSummary(state: Pick<LearnerState, "cards" | "attendance" | "extraLessons" | "tends" | "attempts">, today: string): ProgressSummary {
  return {
    ...summarize(state, today),
    grammarLearned: state.cards.filter((card) => card.itemId.startsWith("grammar:")).length,
    hardWords: hardWords(state.attempts).length,
  };
}

/** The backup/sync payload: trimmed learner state, without the device-only fields. */
export function buildSnapshot(state: LearnerState, now: number, timeZone: string): Snapshot {
  const today = localDate(now, timeZone);
  const firstLessonDate = addDays(today, -(LESSON_DAYS - 1));
  const data: SnapshotData = {
    meta: toSnapshotMeta(state.profile),
    cards: state.cards.map((card) => ({ ...card, stability: round4(card.stability), difficulty: round4(card.difficulty) })),
    attendance: state.attendance,
    lessons: state.lessons.filter((lesson) => lesson.date >= firstLessonDate),
    // Older extra lessons keep their price (it still counts as spent) but not their plan.
    extraLessons: state.extraLessons.map((extra) => (extra.date >= firstLessonDate ? extra : { ...extra, plan: [] })),
    claims: trimClaims(state.claims, now),
    tends: state.tends,
    attempts: trimAttempts(state.attempts, now),
  };
  return { app: SNAPSHOT_APP, version: SNAPSHOT_VERSION, exportedAt: now, summary: summarize(data, today), data };
}

export type ParseResult =
  | { ok: true; snapshot: Snapshot }
  | { ok: false; reason: "invalid" | "newer-version" | "not-a-backup" };

/** Upgrades a raw snapshot object from `fromVersion` to `fromVersion + 1`. */
export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/** Keyed by the version they upgrade from. Version 1 is the first, so none yet. */
export const MIGRATIONS: Record<number, Migration> = {
  // 1 → 2: only adds `forms:` cards, which a version 1 file can't contain.
  1: (snapshot) => snapshot,
  // 2 → 3: no extra lessons were bought before version 3.
  2: (snapshot) => {
    const data = snapshot.data as Record<string, unknown> | undefined;
    return data && typeof data === "object" ? { ...snapshot, data: { ...data, extraLessons: [] } } : snapshot;
  },
  // 3 → 4: no claims were made before version 4.
  3: (snapshot) => {
    const data = snapshot.data as Record<string, unknown> | undefined;
    return data && typeof data === "object" ? { ...snapshot, data: { ...data, claims: [] } } : snapshot;
  },
  // 4 → 5: no friend's plant was tended before version 5.
  4: (snapshot) => {
    const data = snapshot.data as Record<string, unknown> | undefined;
    return data && typeof data === "object" ? { ...snapshot, data: { ...data, tends: [] } } : snapshot;
  },
};

/** Validates a backup file (text or parsed JSON), upgrading older versions. */
export function parseSnapshot(input: unknown, migrations: Record<number, Migration> = MIGRATIONS): ParseResult {
  let raw = input;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return { ok: false, reason: "invalid" };
    }
  }
  if (typeof raw !== "object" || raw === null || (raw as { app?: unknown }).app !== SNAPSHOT_APP) {
    return { ok: false, reason: "not-a-backup" };
  }

  let current = raw as Record<string, unknown>;
  let version = current.version;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 0) {
    return { ok: false, reason: "invalid" };
  }
  if (version > SNAPSHOT_VERSION) return { ok: false, reason: "newer-version" };
  try {
    while (version < SNAPSHOT_VERSION) {
      const migrate = migrations[version];
      if (!migrate) return { ok: false, reason: "invalid" };
      current = { ...migrate(current), version: version + 1 };
      version += 1;
    }
  } catch {
    return { ok: false, reason: "invalid" };
  }

  const parsed = snapshotSchema.safeParse(current);
  return parsed.success ? { ok: true, snapshot: parsed.data } : { ok: false, reason: "invalid" };
}

async function transform(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  // Not awaited: the writes only finish once the readable side is drained below.
  writer.write(bytes as Uint8Array<ArrayBuffer>).catch(() => {});
  writer.close().catch(() => {});
  const chunks: Uint8Array[] = [];
  const reader = stream.readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const out = new Uint8Array(chunks.reduce((size, chunk) => size + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/** Gzipped JSON of the snapshot (the sync payload). */
export function encodeSnapshot(snapshot: Snapshot): Promise<Uint8Array> {
  return transform(new TextEncoder().encode(JSON.stringify(snapshot)), new CompressionStream("gzip"));
}

/** Gunzips and validates a payload; anything unreadable is "invalid". */
export async function decodeSnapshot(bytes: Uint8Array): Promise<ParseResult> {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(await transform(bytes, new DecompressionStream("gzip")));
  } catch {
    return { ok: false, reason: "invalid" };
  }
  return parseSnapshot(text);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

/** Throws on malformed base64. */
export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
