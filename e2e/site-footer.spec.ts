import { test, expect } from "@playwright/test";

/**
 * Every page ends with SiteFooter: one page per layout here, and the Frozen
 * Snapshots in their own specs (describeFrozenSnapshot).
 */
const PAGES = [
  { layout: "the home page", path: "/" },
  { layout: "InteriorLayout", path: "/about" },
  { layout: "EmailGateLayout", path: "/tickets" },
  { layout: "MarkdownLayout", path: "/welcome" },
  { layout: "Layout", path: "/blog" },
];

for (const { layout, path } of PAGES) {
  test(`${layout} ends with SiteFooter`, async ({ page }) => {
    await page.route("https://cascadiajs.kit.com/**", (route) => route.abort());
    await page.goto(path);
    const footer = page.locator("footer");
    await expect(footer).toHaveCount(1);
    await expect(footer).toHaveClass(/cjs-site-footer/);
    await expect(footer.locator(".cjs-kit-signup")).toHaveCount(1);
    await expect(footer.locator('a[href="/privacy"]')).toBeVisible();
  });
}

test("/mailing-list's footer leaves out its signup, as the page has one", async ({
  page,
}) => {
  await page.route("https://cascadiajs.kit.com/**", (route) => route.abort());
  await page.goto("/mailing-list");
  const footer = page.locator("footer.cjs-site-footer");
  await expect(footer.locator(".cjs-kit-signup")).toHaveCount(0);
  await expect(footer.getByRole("heading")).toHaveCount(0);
  await expect(footer.locator('a[href="/privacy"]')).toBeVisible();
  await expect(page.locator("main .cjs-kit-signup")).toHaveCount(1);
});
