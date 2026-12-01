import { test, expect } from "@playwright/test";

/**
 * Event markdown pages get the EventNav instead of the SiteHeader nav; that
 * check lives in event-chrome.spec.ts. Root-level markdown pages get the
 * Featured Event's EventNav when their frontmatter sets `featuredEventNav`,
 * or the 2027 interior template when it sets `interior`. The SiteHeader check
 * lives in blog-index.spec.ts.
 */

test.describe("featuredEventNav markdown pages get the Featured Event's EventNav", () => {
  for (const path of ["/media-kit", "/welcome"]) {
    test(`${path} renders EventNav, not the SiteHeader nav`, async ({
      page,
    }) => {
      await page.goto(path);
      const nav = page.getByRole("navigation");
      await expect(nav).toHaveCount(1);
      // The Featured Event's root is `/`, and only EventNav has Tickets.
      await expect(
        nav.getByRole("link", { name: "CascadiaJS logo" }),
      ).toHaveAttribute("href", "/");
      await expect(nav.getByRole("link", { name: "Tickets" })).toBeVisible();
    });
  }
});

test.describe("interior markdown pages get the 2027 interior template", () => {
  for (const path of ["/mailing-list"]) {
    test(`${path} has the sticky green nav, its h1 and SiteFooter`, async ({
      page,
    }) => {
      await page.route("https://cascadiajs.kit.com/**", (route) =>
        route.abort(),
      );
      await page.goto(path);
      await expect(page.locator(".cjs-home-nav[data-sticky]")).toHaveCount(1);
      await expect(page.locator(".cjs-event-nav")).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator("footer.cjs-site-footer")).toHaveCount(1);
    });
  }
});
