import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { render } from "@/test-utils/render";
import { addAttendance } from "@/storage/attendance";
import { resetStorage } from "@/storage/test-utils";
import { BloomCollection } from "./bloom-collection";

const received = vi.hoisted(() => ({ dates: [] as string[] }));
vi.mock("./use-received", () => ({ useReceivedDates: () => received.dates }));

describe("BloomCollection (feature 046)", () => {
  beforeEach(async () => {
    await resetStorage();
    received.dates = [];
  });

  it("renders nothing before the first bloom (AC-019)", async () => {
    await addAttendance({ date: "2026-11-27", points: 20, bonus: 0, at: 1 });
    received.dates = Array.from({ length: 364 }, () => "2026-11-20");
    const { container } = render(<BloomCollection />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(container).toBeEmptyDOMElement();
  });

  it("lists each bloomed flower with the date of its 365th day (AC-018, AC-019)", async () => {
    // 365 days from friends on 20/11, then the learner's lesson on 27/11 starts a new seed.
    received.dates = Array.from({ length: 365 }, () => "2026-11-20");
    await addAttendance({ date: "2026-11-27", points: 20, bonus: 0, at: 1 });
    render(<BloomCollection />);
    expect(await screen.findByRole("heading", { name: "Những bông hoa bạn đã trồng" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Bông hoa thứ 1" })).toBeInTheDocument();
    expect(screen.getByText("Nở ngày 20/11/2026")).toBeInTheDocument();
  });
});
