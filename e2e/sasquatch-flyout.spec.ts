import { test, expect, type Page } from "@playwright/test";

// The Sasquatch flyout opens in the lower right corner once a visitor has
// been on the site for 15 seconds. Each test installs Playwright's clock to
// fast-forward the wait, and blocks Kit's script so nothing reaches kit.com.
const flyout = (page: Page) => page.locator("[data-sasquatch]");
const DAY = 86_400_000;
const START = Date.parse("2026-12-01T10:00:00-08:00");

test.beforeEach(async ({ page }) => {
  await page.route("https://cascadiajs.kit.com/**", (route) => route.abort());
  await page.clock.install({ time: START });
});

test.describe("the Sasquatch flyout", () => {
  test("opens after 15 seconds, in the lower right corner", async ({
    page,
  }) => {
    // No slide-in, so it's measured where it lands.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    await page.clock.runFor(14_500);
    await expect(flyout(page)).toBeHidden();
    await page.clock.runFor(1_000);
    await expect(flyout(page)).toBeVisible();
    await expect(
      flyout(page).getByRole("heading", {
        name: "Whoa, you spotted a sasquatch!",
      }),
    ).toBeVisible();
    await expect(flyout(page).getByRole("img")).toHaveAttribute(
      "src",
      "/images/flyout/sasquatch.gif",
    );
    await expect(
      flyout(page).locator(".cjs-kit-signup script"),
    ).toHaveAttribute("src", "https://cascadiajs.kit.com/9341cfb9de/index.js");
    const box = await flyout(page).boundingBox();
    const viewport = page.viewportSize()!;
    expect(Math.round(viewport.width - box!.x - box!.width)).toBe(16);
    expect(Math.round(viewport.height - box!.y - box!.height)).toBe(16);
  });

  test("counts the 15 seconds from the visitor's first page", async ({
    page,
  }) => {
    await page.goto("/about");
    await page.clock.runFor(10_000);
    await page.goto("/travel");
    await page.clock.runFor(5_500);
    await expect(flyout(page)).toBeVisible();
  });

  test("stays away for 30 days once closed", async ({ page }) => {
    await page.goto("/about");
    await page.clock.runFor(15_500);
    await flyout(page).getByRole("button", { name: "Close" }).click();
    await expect(flyout(page)).toBeHidden();

    await page.clock.setSystemTime(START + 29 * DAY);
    await page.goto("/travel");
    await page.clock.runFor(20_000);
    await expect(flyout(page)).toBeHidden();

    await page.clock.setSystemTime(START + 31 * DAY);
    await page.goto("/travel");
    await page.clock.runFor(20_000);
    await expect(flyout(page)).toBeVisible();
  });

  test("never shows again once its form is submitted", async ({ page }) => {
    await page.goto("/about");
    await page.clock.runFor(15_500);
    // Kit's script is blocked: stand in for the form it would inject.
    await flyout(page).evaluate((el) => {
      const form = document.createElement("form");
      el.querySelector(".cjs-kit-signup")!.append(form);
      form.addEventListener("submit", (event) => event.preventDefault());
      form.requestSubmit();
    });
    await page.clock.setSystemTime(START + 365 * DAY);
    await page.goto("/travel");
    await page.clock.runFor(20_000);
    await expect(flyout(page)).toBeHidden();
  });

  test("never shows to a ticket holder (who has opened /next-steps/attendees)", async ({
    page,
  }) => {
    await page.goto("/next-steps/attendees");
    await page.goto("/about");
    await page.clock.runFor(20_000);
    await expect(flyout(page)).toBeHidden();
  });

  for (const [form, uid] of [
    ["the View 2027 Tickets form", "44b5c8e9d5"],
    ["the footer's newsletter form", "635889aa26"],
  ]) {
    test(`doesn't show to anyone who submitted ${form}`, async ({ page }) => {
      // Kit's mark in the browser once someone submits one of its forms.
      await page.addInitScript(
        (uid) => localStorage.setItem(`cksubscribed-${uid}`, "1"),
        uid,
      );
      await page.goto("/about");
      await page.clock.runFor(20_000);
      await expect(flyout(page)).toBeHidden();
    });
  }

  for (const path of [
    "/tickets",
    "/buy-tickets",
    "/sponsor",
    "/sponsorships",
    "/2026/cfp",
    "/code-of-conduct",
    "/next-steps/attendees",
  ]) {
    test(`isn't on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(flyout(page)).toHaveCount(0);
    });
  }
});
