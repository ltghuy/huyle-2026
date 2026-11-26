import { describe, expect, it } from "vitest";
import { friendPlantView, plantReport, plantView, stageFor, stageProgress } from "./plant";

const DAY_MS = 24 * 60 * 60 * 1000;

/** `n` consecutive dates ending on `last`. */
function run(n: number, last = "2026-11-27"): string[] {
  const end = Date.parse(`${last}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(end - (n - 1 - i) * DAY_MS).toISOString().slice(0, 10));
}

describe("plantView", () => {
  it("is an empty pot before the first lesson", () => {
    const view = plantView({ ownDates: [], receivedDates: [], today: "2026-11-27" });
    expect(view).toMatchObject({ growth: 0, day: 0, stage: "empty", wilted: false, friendDays: 0, blooms: [] });
    expect(view.next).toEqual({ stage: "seed", inDays: 1 });
  });

  it("is a seed on day 1 and counts a date once", () => {
    const view = plantView({ ownDates: ["2026-11-27", "2026-11-27"], receivedDates: [], today: "2026-11-27" });
    expect(view).toMatchObject({ growth: 1, day: 1, stage: "seed", next: { stage: "sprout", inDays: 2 } });
  });

  it.each([
    [2, "seed"],
    [3, "sprout"],
    [13, "sprout"],
    [14, "young"],
    [59, "young"],
    [60, "leafy"],
    [199, "leafy"],
    [200, "bud"],
    [364, "bud"],
    [365, "bloom"],
  ] as const)("day %i is %s", (day, stage) => {
    expect(stageFor(day)).toBe(stage);
  });

  it("shows the bloom on day 365 with nothing next", () => {
    const view = plantView({ ownDates: run(365), receivedDates: [], today: "2026-11-27" });
    expect(view).toMatchObject({ day: 365, stage: "bloom", next: null, blooms: [] });
  });

  it("starts a new seed after the bloom and dates the flower by its 365th day", () => {
    const dates = run(366);
    const view = plantView({ ownDates: dates, receivedDates: [], today: "2026-11-27" });
    expect(view).toMatchObject({ growth: 366, day: 1, stage: "seed", blooms: [{ date: dates[364] }] });
  });

  it("adds friends' tending to the same growth, one day per tending", () => {
    const view = plantView({ ownDates: run(2), receivedDates: ["2026-11-27", "2026-11-27"], today: "2026-11-27" });
    expect(view).toMatchObject({ growth: 4, day: 4, stage: "sprout", friendDays: 2 });
  });

  it("wilts after a whole missed day, keeps its growth, and is healthy today or yesterday", () => {
    const own = run(20, "2026-11-24");
    expect(plantView({ ownDates: own, receivedDates: [], today: "2026-11-27" })).toMatchObject({ wilted: true, growth: 20 });
    expect(plantView({ ownDates: own, receivedDates: [], today: "2026-11-25" }).wilted).toBe(false);
    expect(plantView({ ownDates: [...own, "2026-11-27"], receivedDates: [], today: "2026-11-27" }).wilted).toBe(false);
  });

  it("is not healed by a friend's tending", () => {
    const view = plantView({ ownDates: ["2026-11-20"], receivedDates: ["2026-11-27"], today: "2026-11-27" });
    expect(view.wilted).toBe(true);
  });
});

describe("friendPlantView", () => {
  it("adds received tendings to the reported days and wilts after a missed day", () => {
    expect(friendPlantView(12, 2, "2026-11-26", "2026-11-27")).toEqual({ growth: 14, day: 14, stage: "young", wilted: false });
    expect(friendPlantView(12, 0, "2026-11-25", "2026-11-27").wilted).toBe(true);
  });

  it("shows only tended days before the friend reports their own", () => {
    expect(friendPlantView(null, 1, null, "2026-11-27")).toEqual({ growth: 1, day: 1, stage: "seed", wilted: false });
  });
});

describe("plantReport", () => {
  it("counts each date once and gives the latest", () => {
    expect(plantReport(["2026-11-26", "2026-11-20", "2026-11-26"])).toEqual({ days: 2, lastDate: "2026-11-26" });
    expect(plantReport([])).toEqual({ days: 0, lastDate: null });
  });
});

describe("stageProgress", () => {
  it("measures the way from this stage to the next", () => {
    expect(stageProgress(0)).toBe(0);
    expect(stageProgress(1)).toBe(0);
    expect(stageProgress(2)).toBe(0.5);
    expect(stageProgress(3)).toBe(0);
    expect(stageProgress(130)).toBe(0.5);
    expect(stageProgress(365)).toBe(1);
  });
});
