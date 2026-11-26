import { beforeEach, describe, expect, it, vi } from "vitest";

let signedIn = true;
let throttled = false;
vi.mock("@/server/auth/session", () => ({
  requireUser: async () =>
    signedIn
      ? { user: { id: "minh", name: "Minh Anh", email: "minh@example.com", image: null } }
      : { response: Response.json({ error: { message: "Bạn cần đăng nhập để tiếp tục." } }, { status: 401 }) },
}));
vi.mock("@/server/db", () => ({ getDb: () => ({}) }));
vi.mock("@/server/social/request", async (original) => ({
  ...(await original<typeof import("@/server/social/request")>()),
  isThrottled: async () => throttled,
}));
const receivedDates = vi.fn();
const friendPlant = vi.fn();
const tend = vi.fn();
vi.mock("@/server/plant/plant.service", async (original) => ({
  isPlausibleDate: (await original<typeof import("@/server/plant/plant.service")>()).isPlausibleDate,
  receivedDates: (...args: unknown[]) => receivedDates(...args),
  friendPlant: (...args: unknown[]) => friendPlant(...args),
  tend: (...args: unknown[]) => tend(...args),
}));

const plantRoute = await import("./route");
const friendRoute = await import("./friend/route");
const tendRoute = await import("./tend/route");

const URL = "https://english.huyle.work/api/plant";
const today = () => new Date().toISOString().slice(0, 10);
const postTend = (body: unknown) =>
  tendRoute.POST(new Request(`${URL}/tend`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
const getFriend = (query: string) => friendRoute.GET(new Request(`${URL}/friend?${query}`));

beforeEach(() => {
  signedIn = true;
  throttled = false;
  for (const mock of [receivedDates, friendPlant, tend]) mock.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("plant routes (feature 046)", () => {
  it("refuse guests", async () => {
    signedIn = false;
    expect((await plantRoute.GET(new Request(URL))).status).toBe(401);
    expect((await getFriend(`id=lan&date=${today()}`)).status).toBe(401);
    expect((await postTend({ friendId: "lan", date: today() })).status).toBe(401);
  });

  it("GET /api/plant returns the received dates", async () => {
    receivedDates.mockResolvedValue(["2026-11-26"]);
    const response = await plantRoute.GET(new Request(URL));
    expect(await response.json()).toEqual({ received: ["2026-11-26"] });
    expect(receivedDates).toHaveBeenCalledWith({}, "minh");
  });

  it("GET /api/plant/friend validates the query, refuses strangers and returns the plant", async () => {
    expect((await getFriend("id=lan&date=yesterday")).status).toBe(422);
    friendPlant.mockResolvedValueOnce({ ok: false, reason: "notFriends" });
    expect((await getFriend(`id=khoa&date=${today()}`)).status).toBe(403);
    const plant = { days: 3, lastDate: today(), received: 1, tendedToday: false };
    friendPlant.mockResolvedValueOnce({ ok: true, plant });
    const response = await getFriend(`id=lan&date=${today()}`);
    expect(await response.json()).toEqual(plant);
  });

  it("POST /api/plant/tend tends, and maps strangers, odd dates, throttling and outages", async () => {
    tend.mockResolvedValueOnce({ ok: true, state: "tended" });
    const ok = await postTend({ friendId: "lan", date: today() });
    expect(await ok.json()).toEqual({ state: "tended" });
    expect(tend).toHaveBeenCalledWith({}, "minh", "lan", today(), expect.any(Number));

    expect((await postTend({ friendId: "lan", date: "2020-01-01" })).status).toBe(422);
    expect((await postTend({ friendId: "lan" })).status).toBe(422);
    tend.mockResolvedValueOnce({ ok: false, reason: "notFriends" });
    expect((await postTend({ friendId: "khoa", date: today() })).status).toBe(403);
    throttled = true;
    expect((await postTend({ friendId: "lan", date: today() })).status).toBe(429);
    throttled = false;
    tend.mockRejectedValueOnce(new Error("D1 down"));
    expect((await postTend({ friendId: "lan", date: today() })).status).toBe(503);
  });
});
