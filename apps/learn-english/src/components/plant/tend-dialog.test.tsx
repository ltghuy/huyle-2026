import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { render } from "@/test-utils/render";
import { addAttendance } from "@/storage/attendance";
import { getAllTends } from "@/storage/tends";
import { resetStorage } from "@/storage/test-utils";
import { blockedReason, TendDialog } from "./tend-dialog";

const plant = vi.hoisted(() => ({ fetch: vi.fn(), post: vi.fn() }));
vi.mock("@/lib/plant-client", async (original) => ({
  ...(await original<typeof import("@/lib/plant-client")>()),
  fetchFriendPlant: (...args: unknown[]) => plant.fetch(...args),
  postTend: (...args: unknown[]) => plant.post(...args),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), info: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const LAN = { id: "lan", name: "Lan" };

async function earn(days: number) {
  for (let i = 0; i < days; i++) await addAttendance({ date: `2026-10-${String(i + 1).padStart(2, "0")}`, points: 20, bonus: 0, at: 1 });
}

describe("TendDialog (feature 046)", () => {
  beforeEach(async () => {
    await resetStorage();
    plant.fetch.mockReset().mockResolvedValue({ days: 4, lastDate: null, received: 0, tendedToday: false });
    plant.post.mockReset();
    for (const fn of Object.values(toast)) fn.mockReset();
  });

  it("shows the friend's plant, the price and the learner's points, and tends on confirm (AC-010, AC-011)", async () => {
    await earn(3);
    plant.post.mockResolvedValue({ state: "tended" });
    const onClose = vi.fn();
    render(<TendDialog friend={LAN} onClose={onClose} />);
    expect(await screen.findByRole("img", { name: "Cây của Lan: mầm non, ngày 4/365" })).toBeInTheDocument();
    expect(screen.getByText("Bạn đang có 60 điểm")).toBeInTheDocument();
    const confirm = screen.getByRole("button", { name: "Chăm cây · 50 điểm" });
    await waitFor(() => expect(confirm).toBeEnabled());
    fireEvent.click(confirm);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith("Bạn đã chăm cây của Lan. Cây được thêm 1 ngày!");
    expect((await getAllTends()).map((tend) => tend.price)).toEqual([50]);
  });

  it("is blocked below 50 points and says how many more are needed (AC-013)", async () => {
    await earn(2);
    render(<TendDialog friend={LAN} onClose={vi.fn()} />);
    expect(await screen.findByText("Bạn cần thêm 10 điểm nữa để chăm cây.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Chăm cây · 50 điểm" })).toBeDisabled();
  });

  it("is blocked when the server says the learner tended this friend today (AC-012)", async () => {
    await earn(3);
    plant.fetch.mockResolvedValue({ days: 4, lastDate: null, received: 1, tendedToday: true });
    render(<TendDialog friend={LAN} onClose={vi.fn()} />);
    expect(await screen.findByText("Hôm nay bạn đã chăm cây này rồi. Mai quay lại nhé!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Chăm cây · 50 điểm" })).toBeDisabled();
  });

  it("stays closed without a friend", () => {
    render(<TendDialog friend={null} onClose={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("blockedReason", () => {
  it("prefers the tended-today reason and never asks for a negative amount", () => {
    expect(blockedReason({ balance: 0, tendedToday: true }, false)).toMatch(/đã chăm/);
    expect(blockedReason({ balance: -20, tendedToday: false }, false)).toBe("Bạn cần thêm 50 điểm nữa để chăm cây.");
    expect(blockedReason({ balance: 50, tendedToday: false }, false)).toBeNull();
  });
});
