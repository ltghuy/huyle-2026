// The daily plant (feature 046). Growth is never stored: it is the learner's
// completed daily-lesson dates plus the dates friends tended the plant. Every
// 365 days of growth make one bloom, and the next day starts a new seed.
import { streaks } from "./attendance";

export const BLOOM_DAYS = 365;
/** Points a learner spends to give a friend's plant one day of growth. */
export const TEND_PRICE = 50;

export type PlantStage = "empty" | "seed" | "sprout" | "young" | "leafy" | "bud" | "bloom";

/** The first day of each stage in a cycle (front-loaded, decisions.md). */
export const STAGE_STARTS: readonly { stage: Exclude<PlantStage, "empty">; day: number }[] = [
  { stage: "seed", day: 1 },
  { stage: "sprout", day: 3 },
  { stage: "young", day: 14 },
  { stage: "leafy", day: 60 },
  { stage: "bud", day: 200 },
  { stage: "bloom", day: BLOOM_DAYS },
];

export interface PlantInput {
  /** The learner's completed daily-lesson dates ("YYYY-MM-DD"); duplicates count once. */
  ownDates: readonly string[];
  /** One date per tending the learner received; two friends on one date are two days. */
  receivedDates: readonly string[];
  /** The learner's local date. */
  today: string;
}

export interface PlantView {
  /** Every day of growth so far, across cycles. */
  growth: number;
  /** Day in the current cycle, 1 to 365; 0 before the first day. */
  day: number;
  stage: PlantStage;
  /** The stage after this one and how many days are left to it; null on the bloom. */
  next: { stage: PlantStage; inDays: number } | null;
  /** The streak is broken: the learner has grown it before but missed a whole day. */
  wilted: boolean;
  /** Days that came from friends, across cycles. */
  friendDays: number;
  /** Earlier flowers, oldest first, each dated by its 365th day of growth. */
  blooms: { date: string }[];
}

export function stageFor(day: number): PlantStage {
  let stage: PlantStage = "empty";
  for (const start of STAGE_STARTS) if (day >= start.day) stage = start.stage;
  return stage;
}

function nextStage(day: number): PlantView["next"] {
  const next = STAGE_STARTS.find((start) => start.day > day);
  return next ? { stage: next.stage, inDays: next.day - day } : null;
}

export function plantView({ ownDates, receivedDates, today }: PlantInput): PlantView {
  const own = [...new Set(ownDates)];
  const events = [...own, ...receivedDates].sort();
  const growth = events.length;
  const day = growth === 0 ? 0 : ((growth - 1) % BLOOM_DAYS) + 1;
  const completed = growth === 0 ? 0 : Math.floor((growth - 1) / BLOOM_DAYS);
  const blooms = Array.from({ length: completed }, (_, i) => ({ date: events[(i + 1) * BLOOM_DAYS - 1] }));
  return {
    growth,
    day,
    stage: stageFor(day),
    next: nextStage(day),
    wilted: own.length > 0 && streaks(own, today).current === 0,
    friendDays: receivedDates.length,
    blooms,
  };
}

/** What a device tells the server about its own plant with each upload, so friends can see it. */
export function plantReport(ownDates: readonly string[]): { days: number; lastDate: string | null } {
  const own = [...new Set(ownDates)].sort();
  return { days: own.length, lastDate: own.at(-1) ?? null };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const dayNumber = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);

/**
 * A friend's plant from what the server knows (feature 046, AC-010): their reported own days,
 * the tendings they received, and their latest completed date for the wilted look.
 */
export function friendPlantView(days: number | null, received: number, lastDate: string | null, today: string): Pick<PlantView, "growth" | "day" | "stage" | "wilted"> {
  const growth = (days ?? 0) + received;
  const day = growth === 0 ? 0 : ((growth - 1) % BLOOM_DAYS) + 1;
  return { growth, day, stage: stageFor(day), wilted: lastDate !== null && dayNumber(today) - dayNumber(lastDate) > 1 };
}

/** How far the plant is from its current stage to the next, 0 to 1; 1 on the bloom. */
export function stageProgress(day: number): number {
  const next = STAGE_STARTS.find((start) => start.day > day);
  if (!next) return 1;
  const from = STAGE_STARTS.findLast((start) => start.day <= day)?.day ?? 0;
  return (day - from) / (next.day - from);
}
