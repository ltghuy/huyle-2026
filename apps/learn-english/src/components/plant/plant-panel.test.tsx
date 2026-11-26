import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { render } from "@/test-utils/render";
import { localDate } from "@/learning/attendance";
import { addAttendance } from "@/storage/attendance";
import { resetStorage } from "@/storage/test-utils";
import { PLANT_SEEN_KEY, PlantPanel } from "./plant-panel";

const received = vi.hoisted(() => ({ dates: [] as string[] }));
vi.mock("./use-received", () => ({ useReceivedDates: () => received.dates }));

const TZ = "Asia/Ho_Chi_Minh";
/** The day line, whose "/365" sits in its own span. */
const dayText = (day: number) => (_: string, element: Element | null) => element?.tagName === "P" && element.textContent === `Ngày ${day}/365`;
const DAY_MS = 86_400_000;
const dayAgo = (days: number) => localDate(Date.now() - days * DAY_MS, TZ);

async function attend(...daysAgo: number[]) {
  for (const days of daysAgo) await addAttendance({ date: dayAgo(days), points: 20, bonus: 0, at: Date.now() - days * DAY_MS });
}

describe("PlantPanel (feature 046)", () => {
  beforeEach(async () => {
    await resetStorage();
    localStorage.clear();
    received.dates = [];
  });

  it("invites a first lesson before any growth (AC-001)", async () => {
    render(<PlantPanel timeZone={TZ} />);
    expect(await screen.findByText(dayText(0))).toBeInTheDocument();
    expect(screen.getByText("Học xong bài hôm nay để gieo hạt đầu tiên.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Cây của bạn: chậu đất, ngày 0/365" })).toBeInTheDocument();
  });

  it("counts completed days and says what comes next (AC-001, AC-003, AC-004)", async () => {
    await attend(0, 1);
    render(<PlantPanel timeZone={TZ} />);
    expect(await screen.findByText(dayText(2))).toBeInTheDocument();
    expect(screen.getByText("Còn 1 ngày nữa là nảy mầm.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Cây của bạn: hạt giống, ngày 2/365" })).toBeInTheDocument();
    // The stage chip and the bar toward the next stage (design pass).
    expect(screen.getByText("Hạt giống")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Tiến tới bước tiếp theo: 50%" })).toBeInTheDocument();
  });

  it("wilts after a missed day but keeps the growth (AC-006)", async () => {
    await attend(3, 4, 5);
    render(<PlantPanel timeZone={TZ} />);
    expect(await screen.findByText(dayText(3))).toBeInTheDocument();
    expect(screen.getByText("Cây đang héo. Học bài hôm nay để cây tươi lại nhé.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /đang héo/ })).toBeInTheDocument();
  });

  it("adds friends' tending and says how many days came from them (AC-015)", async () => {
    await attend(0);
    received.dates = [dayAgo(0), dayAgo(0)];
    render(<PlantPanel timeZone={TZ} />);
    expect(await screen.findByText(dayText(3))).toBeInTheDocument();
    expect(screen.getByText("2 ngày nhờ bạn bè chăm")).toBeInTheDocument();
  });

  it("blooms on day 365 with a one-time celebration (AC-017)", async () => {
    await attend(0);
    received.dates = Array.from({ length: 364 }, () => dayAgo(1));
    render(<PlantPanel timeZone={TZ} />);
    expect(await screen.findByText(dayText(365))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Cây của bạn: hoa nở, ngày 365/365" })).toBeInTheDocument();
    expect(screen.getByText("Hoa đã nở! Bài học tới sẽ gieo một hạt mới.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Chúc mừng! Bạn đã chăm cây tròn 365 ngày.");
  });

  it("plays the grow animation only for a day this device hasn't shown (AC-005)", async () => {
    await attend(0);
    const first = render(<PlantPanel timeZone={TZ} />);
    await screen.findByText(dayText(1));
    expect(first.container.querySelector(".plant-grow")).not.toBeNull();
    expect(localStorage.getItem(PLANT_SEEN_KEY)).toBe("1");
    first.unmount();

    const again = render(<PlantPanel timeZone={TZ} />);
    await screen.findByText(dayText(1));
    expect(again.container.querySelector(".plant-grow")).toBeNull();
  });
});
