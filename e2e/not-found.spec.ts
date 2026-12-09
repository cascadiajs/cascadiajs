import { expect, test } from "@playwright/test";

/** The 404 page, on the 2027 interior template. */
test.describe("the 404 page", () => {
  const video = (page: import("@playwright/test").Page) =>
    page.locator(".cjs-not-found-video");

  test.beforeEach(async ({ page, baseURL }) => {
    // The video comes from a third party; keep the suite off the network.
    const origin = new URL(baseURL!).origin;
    await page.route(
      (url) => url.origin !== origin,
      (route) => route.abort(),
    );
  });

  test("is a 404 with the green nav, not the Event nav, and a visible h1", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-page-anywhere");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    await expect(page.locator(".cjs-event-nav")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".cjs-site-footer")).toHaveCount(1);
  });

  test("shows the video as decoration, with a pause button", async ({
    page,
  }) => {
    await page.goto("/no-such-page-anywhere");
    await expect(video(page)).toBeVisible();
    await expect(video(page).locator("video")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    const button = video(page).getByRole("button");
    await expect(button).toHaveAccessibleName("Pause video");
    await button.click();
    await expect(button).toHaveAccessibleName("Play video");
    expect(
      await video(page)
        .locator("video")
        .evaluate((v: HTMLVideoElement) => v.paused),
    ).toBe(true);
  });

  test("has no video for visitors who prefer reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/no-such-page-anywhere");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(video(page)).toBeHidden();
  });
});
