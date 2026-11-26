// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { accountProgress } from "@/server/db/schema";
import { sendRequest } from "@/server/social/friends.service";
import { listNotifications } from "@/server/social/notifications.service";
import { socialDb } from "@/test-utils/social-db";
import { friendPlant, isPlausibleDate, receivedDates, tend } from "./plant.service";

const NOW = Date.parse("2026-11-27T10:00:00Z");
let handle: ReturnType<typeof socialDb>;
const db = () => handle.db;

async function befriend(a: string, b: string) {
  await sendRequest(db(), a, b, NOW);
  await sendRequest(db(), b, a, NOW);
}

beforeEach(async () => {
  handle = socialDb(NOW);
  await befriend("minh", "lan");
});

describe("tending a friend's plant (feature 046)", () => {
  it("adds one day for the owner and tells them through the bell (AC-011, AC-014)", async () => {
    expect(await tend(db(), "minh", "lan", "2026-11-27", NOW)).toEqual({ ok: true, state: "tended" });
    expect(await receivedDates(db(), "lan")).toEqual(["2026-11-27"]);
    const items = (await listNotifications(db(), "lan", NOW)).items;
    expect(items.find((item) => item.kind === "plant_tended")).toMatchObject({ kind: "plant_tended", actor: { id: "minh" }, read: false });
  });

  it("allows one tending per friend per date, without raising the bell again (AC-012)", async () => {
    await tend(db(), "minh", "lan", "2026-11-27", NOW);
    expect(await tend(db(), "minh", "lan", "2026-11-27", NOW + 1000)).toEqual({ ok: true, state: "already" });
    expect(await receivedDates(db(), "lan")).toEqual(["2026-11-27"]);
    const bell = (await listNotifications(db(), "lan", NOW + 1000)).items.find((item) => item.kind === "plant_tended");
    expect(bell?.createdAt).toBe(NOW);
    expect(await tend(db(), "minh", "lan", "2026-11-28", NOW + 1000)).toEqual({ ok: true, state: "tended" });
  });

  it("counts two friends on the same date as two days", async () => {
    await befriend("khoa", "lan");
    await tend(db(), "minh", "lan", "2026-11-27", NOW);
    await tend(db(), "khoa", "lan", "2026-11-27", NOW);
    expect(await receivedDates(db(), "lan")).toEqual(["2026-11-27", "2026-11-27"]);
  });

  it("refuses learners who aren't friends, and yourself", async () => {
    expect(await tend(db(), "khoa", "lan", "2026-11-27", NOW)).toEqual({ ok: false, reason: "notFriends" });
    expect(await tend(db(), "minh", "minh", "2026-11-27", NOW)).toEqual({ ok: false, reason: "self" });
    expect(await friendPlant(db(), "khoa", "lan", "2026-11-27")).toEqual({ ok: false, reason: "notFriends" });
  });

  it("keeps the growth after the friendship ends or the tender deletes their account", async () => {
    await tend(db(), "minh", "lan", "2026-11-27", NOW);
    handle.sqlite.exec("DELETE FROM user WHERE id = 'minh'");
    expect(await receivedDates(db(), "lan")).toEqual(["2026-11-27"]);
  });
});

describe("a friend's plant (feature 046, AC-010)", () => {
  it("shows the friend's reported days, tendings received and whether the viewer tended today", async () => {
    expect(await friendPlant(db(), "minh", "lan", "2026-11-27")).toEqual({ ok: true, plant: { days: null, lastDate: null, received: 0, tendedToday: false } });
    await db().insert(accountProgress).values({ userId: "lan", data: Buffer.from([]), rev: 1, size: 0, createdAt: NOW, updatedAt: NOW, plantDays: 12, plantLastDate: "2026-11-26" });
    await tend(db(), "minh", "lan", "2026-11-27", NOW);
    expect(await friendPlant(db(), "minh", "lan", "2026-11-27")).toEqual({ ok: true, plant: { days: 12, lastDate: "2026-11-26", received: 1, tendedToday: true } });
    expect(await friendPlant(db(), "minh", "lan", "2026-11-28")).toMatchObject({ plant: { tendedToday: false } });
  });
});

describe("isPlausibleDate", () => {
  it("accepts dates within a day of the UTC date", () => {
    expect(isPlausibleDate("2026-11-26", NOW)).toBe(true);
    expect(isPlausibleDate("2026-11-27", NOW)).toBe(true);
    expect(isPlausibleDate("2026-11-28", NOW)).toBe(true);
    expect(isPlausibleDate("2026-11-25", NOW)).toBe(false);
    expect(isPlausibleDate("2026-11-29", NOW)).toBe(false);
  });
});
