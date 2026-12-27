import { expect, test } from "@playwright/test";

/**
 * Pages of the Frozen Snapshots: legacy captures (ADR-0008) with SiteFooter in
 * place of their legacy footer, not Layout-rendered. Sitewide checks of
 * Layout's output exclude or relax them.
 */
export const FROZEN_SNAPSHOT_PAGES = ["2024.html", "2025.html"];

export const DESKTOP = { width: 1280, height: 900 };
export const MOBILE = { width: 390, height: 844 };

/**
 * Shared checks for a Frozen Snapshot page (ADR-0008): a legacy page captured
 * as its exact rendered HTML, with SiteFooter in place of its legacy footer.
 * The page is not rebuilt, so these assert only what the capture must
 * guarantee: it is served at its legacy URL, it ends with SiteFooter, it
 * decodes as UTF-8, and every same-origin link and asset resolves inside
 * this site.
 * Third-party requests are aborted so the suite never waits on them.
 */
export function describeFrozenSnapshot({
  year,
  title,
  sampleText,
  deadAssets = [],
  pastEventBanner = false,
  talkPages = false,
}: {
  year: string;
  title: string;
  /** Visible text containing non-ASCII characters, to catch mis-decoding. */
  sampleText: string;
  /** Same-origin assets that were already broken on the legacy page. */
  deadAssets?: string[];
  /** Whether the page starts with PastEventBanner. */
  pastEventBanner?: boolean;
  /** Whether its Speaker cards link to the Event's restored Talk pages (ADR-0018). */
  talkPages?: boolean;
}) {
  test.describe(`${year} Frozen Snapshot`, () => {
    test.beforeEach(async ({ page, baseURL }) => {
      const origin = new URL(baseURL!).origin;
      await page.route(
        (url) => url.origin !== origin,
        (route) => route.abort(),
      );
    });

    test("is served at the legacy URL with the legacy title", async ({
      page,
    }) => {
      // The status and <title> are in the HTML, so don't wait for the
      // snapshot's many images to load: that wait timed out once in CI.
      const response = await page.goto(`/${year}`, {
        waitUntil: "domcontentloaded",
      });
      expect(response?.status()).toBe(200);
      await expect(page).toHaveTitle(title);
    });

    test("ends with SiteFooter in place of the legacy footer", async ({
      page,
    }) => {
      await page.goto(`/${year}`);
      const footer = page.locator("footer");
      await expect(footer).toHaveCount(1);
      await expect(footer).toHaveClass(/cjs-site-footer/);
      await expect(footer.locator('a[href="/privacy"]')).toBeVisible();
      await expect(page.locator("main-footer footer")).toHaveCount(0);
    });

    test(`${pastEventBanner ? "starts with" : "has no"} PastEventBanner`, async ({
      page,
    }) => {
      await page.goto(`/${year}`);
      const banner = page.locator(".cjs-past-event-banner");
      if (!pastEventBanner) {
        await expect(banner).toHaveCount(0);
        return;
      }
      await expect(banner).toBeVisible();
      expect((await banner.boundingBox())!.y).toBe(0);
      await expect(banner.getByRole("link")).toHaveAttribute("href", "/");
    });

    test(`its Speaker cards keep their hover overlay and ${talkPages ? "link to their Talk pages" : "aren't links"}`, async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(`/${year}`);
      const cards = page.locator("talks-item .talk-item");
      const count = await cards.count();
      expect(count).toBeGreaterThan(0);
      const links = page.locator("talks-item a");
      if (talkPages) {
        await expect(links).toHaveCount(count);
        for (const href of await links.evaluateAll((as) =>
          as.map((a) => a.getAttribute("href")!),
        )) {
          expect(href).toMatch(new RegExp(`^/${year}/talks/[a-z0-9-]+$`));
        }
      } else {
        await expect(links).toHaveCount(0);
      }
      const overlay = cards.first().locator(".overlay");
      await expect(overlay).toHaveCSS("opacity", "0");
      // Hover again until it shows: images loading late can shift the card
      // out from under the mouse when the whole suite runs at once.
      await expect(async () => {
        await cards.first().locator(".speaker").hover();
        await expect(overlay).toHaveCSS("opacity", "1", { timeout: 1000 });
      }).toPass();
    });

    if (talkPages) {
      test("each Talk page it links to renders the Talk and its Speaker", async ({
        page,
      }) => {
        await page.goto(`/${year}`);
        const hrefs = await page
          .locator("talks-item a")
          .evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
        for (const href of hrefs) {
          const response = await page.goto(href, {
            waitUntil: "domcontentloaded",
          });
          expect(response?.status(), href).toBe(200);
          await expect(page.locator(".page-title h1"), href).not.toBeEmpty();
          await expect(page.locator(".cjs-past-event-banner")).toBeVisible();
          await expect(page.locator(".cjs-past-talk-speaker img")).toHaveCount(
            1,
          );
          await expect(
            page.locator(`.cjs-past-talk a[href="/${year}"]`),
          ).toHaveCount(1);
        }
      });
    }

    test("its nav shows only the logo, linked to the Event root", async ({
      page,
    }) => {
      await page.goto(`/${year}`);
      const links = page.locator("nav.secondary a");
      await expect(links).toHaveCount(1);
      await expect(links).toHaveAttribute("href", `/${year}`);
      await expect(links.getByRole("img")).toBeVisible();
    });

    test("it has no tickets or sponsor button", async ({ page }) => {
      await page.goto(`/${year}`);
      await expect(page.locator(".cta")).toHaveCount(0);
    });

    test("decodes as UTF-8", async ({ page }) => {
      await page.goto(`/${year}`);
      await expect(page.getByText(sampleText).first()).toBeVisible();
    });

    test("references no legacy asset paths", async ({ page }) => {
      await page.goto(`/${year}`);
      expect(await page.content()).not.toContain("/_public/");
    });

    test("every same-origin link resolves", async ({ page }) => {
      await page.goto(`/${year}`);
      const hrefs = await page
        .locator('a[href^="/"]')
        .evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
      const paths = [...new Set(hrefs.map((h) => h.split("#")[0]))];
      expect(paths.length).toBeGreaterThan(0);
      for (const path of paths) {
        const response = await page.request.get(path);
        expect(response.status(), path).toBe(200);
      }
    });

    test("every same-origin asset resolves", async ({ page }) => {
      await page.goto(`/${year}`);
      const urls = await page.evaluate(() => [
        ...[...document.querySelectorAll("img[src], source[src]")].map(
          (e) => e.getAttribute("src")!,
        ),
        ...[...document.querySelectorAll("link[href]")].map(
          (e) => e.getAttribute("href")!,
        ),
        ...[
          ...document.querySelectorAll(
            'meta[content^="https://cascadiajs.com/"]',
          ),
        ].map((e) => e.getAttribute("content")!),
      ]);
      const assets = [
        ...new Set(
          urls
            .map((u) => u.replace(/^https:\/\/cascadiajs\.com(?=\/)/, ""))
            .filter(
              (u) =>
                u.startsWith(`/images/events/${year}/`) ||
                u.startsWith(`/events/${year}/`),
            ),
        ),
      ];
      expect(assets.length).toBeGreaterThan(0);
      for (const asset of assets) {
        const response = await page.request.get(asset);
        expect(response.status(), asset).toBe(
          deadAssets.includes(asset) ? 404 : 200,
        );
      }
    });
  });
}
