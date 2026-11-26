import { expect, test, type Browser, type Page } from "@playwright/test";
import { E2E_USERS, signInAs, skipPlacement, skipWelcome } from "../helpers";

// Feature 046 on the Cloudflare preview: Mai, who has 60 points, tends her friend Nam's plant
// from the friends list; Nam's plant gains a day from friends and his bell says who tended it.

type User = (typeof E2E_USERS)[keyof typeof E2E_USERS];

async function signedIn(browser: Browser, user: User, baseURL: string): Promise<Page> {
  const context = await browser.newContext({ baseURL, locale: "vi-VN", timezoneId: "Asia/Ho_Chi_Minh", reducedMotion: "reduce" });
  await signInAs(context, user, baseURL);
  const page = await context.newPage();
  await skipPlacement(page);
  await skipWelcome(page);
  return page;
}

/** Three past daily lessons (60 points) straight into this browser's progress store. */
async function earnSixtyPoints(page: Page) {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("learn-english");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const tx = db.transaction("attendance", "readwrite");
    for (const date of ["2026-01-01", "2026-01-02", "2026-01-03"]) tx.objectStore("attendance").put({ date, points: 20, bonus: 0, at: Date.now() });
    await new Promise((resolve) => (tx.oncomplete = resolve));
    db.close();
  });
  await page.reload();
}

test("tending a friend's plant spends 50 points and gives the friend a day", async ({ browser, baseURL }) => {
  const mai = await signedIn(browser, E2E_USERS.mai, baseURL!);
  await earnSixtyPoints(mai);
  // AC-001: her own plant counts her three days (wilted: they are long past).
  await expect(mai.getByText("Ngày 3/365")).toBeVisible();

  // AC-009, AC-010: "Chăm cây" in Nam's menu opens his plant with the price and her points.
  const friends = mai.getByRole("region", { name: "Bạn bè" });
  await friends.getByRole("button", { name: "Tùy chọn cho Nam" }).click();
  await mai.getByRole("menuitem", { name: "Chăm cây" }).click();
  const dialog = mai.getByRole("dialog", { name: "Cây của Nam" });
  await expect(dialog.getByRole("img", { name: /^Cây của Nam:/ })).toBeVisible();
  await expect(dialog.getByText("Bạn đang có 60 điểm")).toBeVisible();

  // A server reused from an earlier run today already has this tending (AC-012): then only the
  // blocked state can be checked.
  const confirm = dialog.getByRole("button", { name: "Chăm cây · 50 điểm" });
  const tendedBefore = await dialog.getByText("Hôm nay bạn đã chăm cây này rồi. Mai quay lại nhé!").isVisible();
  if (!tendedBefore) {
    await confirm.click();
    await expect(mai.getByText("Bạn đã chăm cây của Nam. Cây được thêm 1 ngày!")).toBeVisible();
    // AC-016: 50 points spent.
    await expect(mai.getByText("Điểm hiện có").locator("..")).toContainText("10");
    await friends.getByRole("button", { name: "Tùy chọn cho Nam" }).click();
    await mai.getByRole("menuitem", { name: "Chăm cây" }).click();
  }
  // AC-012: once per friend per day.
  await expect(dialog.getByText("Hôm nay bạn đã chăm cây này rồi. Mai quay lại nhé!")).toBeVisible();
  await expect(confirm).toBeDisabled();

  // AC-014, AC-015: Nam's plant shows the day from a friend, and his bell says who.
  const nam = await signedIn(browser, E2E_USERS.nam, baseURL!);
  await expect(nam.getByText(/\d+ ngày nhờ bạn bè chăm/)).toBeVisible();
  const bell = nam.getByRole("button", { name: /^Thông báo, \d+ chưa đọc$/ });
  await expect(bell).toBeVisible({ timeout: 15_000 });
  await bell.click();
  await expect(nam.getByRole("dialog").getByText("Mai đã chăm cây của bạn")).toBeVisible();
});
