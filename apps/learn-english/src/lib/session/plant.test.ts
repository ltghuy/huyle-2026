import { beforeEach, describe, expect, it, vi } from "vitest";
import { localDate } from "@/learning/attendance";
import { SocialError } from "@/lib/social-client";
import { addAttendance } from "@/storage/attendance";
import { getAllTends } from "@/storage/tends";
import { resetStorage } from "@/storage/test-utils";
import { tendFriendPlant, tendId, tendOffer } from "./plant";

const postTend = vi.hoisted(() => vi.fn());
vi.mock("@/lib/plant-client", () => ({ postTend: (...args: unknown[]) => postTend(...args) }));

const TZ = "Asia/Ho_Chi_Minh";
const NOW = Date.parse("2026-11-27T05:00:00Z");
const TODAY = localDate(NOW, TZ);

async function earn(days: number) {
  for (let i = 0; i < days; i++) await addAttendance({ date: `2026-10-${String(i + 1).padStart(2, "0")}`, points: 20, bonus: 0, at: NOW });
}

describe("tendFriendPlant (feature 046)", () => {
  beforeEach(async () => {
    await resetStorage();
    postTend.mockReset();
  });

  it("refuses below 50 points without calling the server (AC-013)", async () => {
    await earn(2);
    expect(await tendFriendPlant("lan", TZ, NOW)).toEqual({ status: "not-enough" });
    expect(postTend).not.toHaveBeenCalled();
  });

  it("tends, records 50 points spent and blocks a second tending today (AC-011, AC-012, AC-016)", async () => {
    await earn(3);
    postTend.mockResolvedValue({ state: "tended" });
    expect(await tendFriendPlant("lan", TZ, NOW)).toEqual({ status: "tended" });
    expect(postTend).toHaveBeenCalledWith("lan", TODAY);
    expect(await getAllTends()).toEqual([{ id: tendId("lan", TODAY), friendId: "lan", date: TODAY, price: 50, at: NOW }]);
    expect(await tendOffer("lan", TZ, NOW)).toEqual({ today: TODAY, balance: 10, tendedToday: true });

    expect(await tendFriendPlant("lan", TZ, NOW + 1000)).toEqual({ status: "already" });
    expect(postTend).toHaveBeenCalledTimes(1);
  });

  it("records the same single charge when another device already tended today", async () => {
    await earn(3);
    postTend.mockResolvedValue({ state: "already" });
    expect(await tendFriendPlant("lan", TZ, NOW)).toEqual({ status: "already" });
    // Same id as the other device's row, so after a sync the learner has paid once.
    expect((await getAllTends()).map((tend) => tend.id)).toEqual([tendId("lan", TODAY)]);
  });

  it("takes no points when the server fails", async () => {
    await earn(3);
    postTend.mockRejectedValue(new SocialError("Khu vườn đang tạm nghỉ, bạn thử lại sau nhé.", 503));
    expect(await tendFriendPlant("lan", TZ, NOW)).toEqual({ status: "failed", message: "Khu vườn đang tạm nghỉ, bạn thử lại sau nhé." });
    expect(await getAllTends()).toEqual([]);
  });
});
