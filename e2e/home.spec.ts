import { test, expect, type Page } from "@playwright/test";

/**
 * The 2027 landing page at `/` has its own chrome from the Figma mockup:
 * HomeNav instead of the Event nav.
 */

test.describe("the home page", () => {
  test("the description, share descriptions and hero say what the conference is", async ({
    page,
  }) => {
    await page.goto("/");
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(description).toContain(
      "Web + AI conference for the Pacific Northwest",
    );
    for (const selector of [
      'meta[property="og:description"]',
      'meta[name="twitter:description"]',
    ]) {
      await expect(page.locator(selector)).toHaveAttribute(
        "content",
        description!,
      );
    }
    await expect(
      page.getByText(
        "Two days of talks, workshops and conversations with 600+ developers",
      ),
    ).toBeVisible();
  });

  test("keeps the sponsor pitch out of search snippets", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#sponsor")).toHaveAttribute("data-nosnippet");
  });

  test("has HomeNav, not the Event nav", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation");
    await expect(nav).toHaveCount(1);
    await expect(
      nav.getByRole("link", { name: "CascadiaJS home" }),
    ).toHaveAttribute("href", "/");
    await expect(nav.getByRole("link", { name: "Sponsor" })).toHaveAttribute(
      "href",
      "/sponsor",
    );
    await expect(nav.getByRole("link", { name: "Tickets" })).toHaveAttribute(
      "href",
      "/tickets",
    );
    await expect(page.locator(".cjs-event-nav")).toHaveCount(0);
  });

  test("has SiteFooter", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator(".cjs-site-footer");
    await expect(
      footer.getByRole("heading", { name: "Stay in touch!" }),
    ).toBeVisible();
    await expect(
      footer.getByRole("link", { name: "Code of Conduct" }),
    ).toHaveAttribute("href", "/code-of-conduct");
  });

  test("has one h1, the tagline", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(
      /A Web \+ AI conference for\s*the Pacific Northwest/,
    );
  });

  test("About links to the About page", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "About" })).toHaveAttribute(
      "href",
      "/about",
    );
  });

  test("Schedule and Attend link to their pages; the order is Speakers, CFP, Schedule, Attend, About, Sponsor", async ({
    page,
  }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Attend" })).toHaveAttribute(
      "href",
      "/attend",
    );
    await expect(nav.getByRole("link", { name: "Schedule" })).toHaveAttribute(
      "href",
      "/schedule",
    );
    await expect(nav.getByRole("listitem")).toHaveText([
      "Speakers",
      "CFP",
      "Schedule",
      "Attend",
      "About",
      "Sponsor",
    ]);
  });

  test("Speakers jumps to the Speakers section", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    const speakers = nav.getByRole("link", { name: "Speakers" });
    await expect(speakers).toHaveAttribute("href", "/#speakers");
    // From the top of the page, where the nav is away until it has focus.
    await speakers.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#speakers$/);
    await expect(
      page.getByRole("heading", { level: 2, name: "Speakers" }),
    ).toBeInViewport();
  });

  test("on phones, Speakers in the menu jumps there and closes the menu", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await scrollPastHero(page);
    const nav = page.getByRole("navigation", { name: "Main" });
    const menu = nav.getByRole("button", { name: "Menu" });
    await menu.click();
    await nav.getByRole("link", { name: "Speakers" }).click();
    await expect(page).toHaveURL(/#speakers$/);
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(
      page.getByRole("heading", { level: 2, name: "Speakers" }),
    ).toBeInViewport();
  });

  test("leaves out the items hidden for now", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByText("Trainings", { exact: true })).toHaveCount(0);
    for (const label of ["CFP", "Sponsor", "Tickets"]) {
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    }
  });

  test.describe("the hero video", () => {
    const video = (page: Page) => page.locator(".cjs-home-hero-video video");
    const isPaused = (page: Page) =>
      video(page).evaluate((el: HTMLVideoElement) => el.paused);

    test("plays, and the button pauses and plays it", async ({ page }) => {
      await page.goto("/");
      await expect.poll(() => isPaused(page)).toBe(false);

      await page.getByRole("button", { name: "Pause video" }).click();
      await expect.poll(() => isPaused(page)).toBe(true);

      await page.getByRole("button", { name: "Play video" }).click();
      await expect.poll(() => isPaused(page)).toBe(false);
    });

    test("with reduced motion, stays on the poster until someone presses play", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await expect(
        page.getByRole("button", { name: "Play video" }),
      ).toBeVisible();
      expect(await isPaused(page)).toBe(true);
    });
  });

  test.describe("the photo gallery", () => {
    const playState = (page: Page) =>
      page.locator("[data-home-gallery-track]").evaluate((el) => {
        const style = getComputedStyle(el);
        return style.animationName === "none"
          ? "still"
          : style.animationPlayState;
      });

    // Each photo's image file, minus Astro's per-build hash and size.
    const order = (page: Page) =>
      page
        .locator("[data-home-gallery-track] img")
        .evaluateAll((imgs) =>
          imgs.map((img) =>
            decodeURIComponent((img as HTMLImageElement).src).replace(
              /.*\/([^/.]+)\..*/,
              "$1",
            ),
          ),
        );

    test("shuffles the photos, with both sets in the same order", async ({
      page,
    }) => {
      // A seeded Math.random, so two visits get two known orders.
      const visit = async (seed: number) => {
        await page.addInitScript((start) => {
          let state = start;
          Math.random = () => {
            state = (state * 1103515245 + 12345) % 2 ** 31;
            return state / 2 ** 31;
          };
        }, seed);
        await page.goto("/");
        const photos = await order(page);
        const half = photos.length / 2;
        expect(photos.slice(half)).toEqual(photos.slice(0, half));
        return photos.slice(0, half);
      };
      const first = await visit(1);
      const second = await visit(2);
      expect(second).not.toEqual(first);
      expect([...second].sort()).toEqual([...first].sort());
    });

    test("keeps moving while hovered", async ({ page }) => {
      await page.goto("/");
      await expect.poll(() => playState(page)).toBe("running");
      // Playwright won't hover a moving element, so move the mouse there.
      await page
        .locator(".cjs-home-gallery")
        .evaluate((el) => el.scrollIntoView({ block: "center" }));
      const box = (await page.locator(".cjs-home-gallery").boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      expect(
        await page
          .locator(".cjs-home-gallery")
          .evaluate((el) => el.matches(":hover")),
      ).toBe(true);
      expect(await playState(page)).toBe("running");
    });

    test("scrolls, and the button pauses and plays it", async ({ page }) => {
      await page.goto("/");
      await expect.poll(() => playState(page)).toBe("running");

      await page.getByRole("button", { name: "Pause photo gallery" }).click();
      await page.mouse.move(0, 0);
      await expect.poll(() => playState(page)).toBe("paused");

      await page.getByRole("button", { name: "Play photo gallery" }).click();
      await page.mouse.move(0, 0);
      await expect.poll(() => playState(page)).toBe("running");
    });

    test("with reduced motion, stays still until someone presses play", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await expect(
        page.getByRole("button", { name: "Play photo gallery" }),
      ).toBeVisible();
      expect(await playState(page)).toBe("still");
    });
  });

  /** The top of the home nav, relative to the window: -75 is slid away. */
  const navTop = async (page: Page) =>
    Math.round(
      (await page
        .getByRole("navigation", { name: "Main" })
        .evaluate((el) => el.getBoundingClientRect().top)) as number,
    );

  /** Scroll to just past the hero video, where the nav shows at any width. */
  const scrollPastHero = async (page: Page) => {
    await page.evaluate(() => {
      const hero = document.querySelector("[data-home-nav-pin]")!;
      scrollTo(0, hero.getBoundingClientRect().bottom + scrollY + 10);
    });
    await expect.poll(() => navTop(page)).toBe(0);
  };

  test.describe("from 880px up, where the full nav fits on one line", () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test("the nav takes no room: What to Expect is 64px below the photo", async ({
      page,
    }) => {
      await page.goto("/");
      const gap = await page.evaluate(() => {
        const hero = document.querySelector("[data-home-nav-pin]")!;
        const first = document.querySelector("#what-to-expect dl")!;
        return (
          first.getBoundingClientRect().top -
          hero.getBoundingClientRect().bottom
        );
      });
      expect(Math.round(gap)).toBe(64);
    });

    test("the nav slides in once the hero photo reaches the top", async ({
      page,
    }) => {
      await page.goto("/");
      const heroTop = await page
        .locator("[data-home-nav-pin]")
        .evaluate((el) => el.getBoundingClientRect().top + scrollY);

      // Above the window until the photo's top reaches the top.
      await page.evaluate((y) => scrollTo(0, y), heroTop - 10);
      await expect.poll(() => navTop(page)).toBe(-75);

      await page.evaluate((y) => scrollTo(0, y), heroTop + 10);
      await expect.poll(() => navTop(page)).toBe(0);

      await page.evaluate(() => scrollTo(0, 0));
      await expect.poll(() => navTop(page)).toBe(-75);
    });

    test("the nav slides in while it has keyboard focus", async ({ page }) => {
      await page.goto("/");
      await page
        .getByRole("navigation", { name: "Main" })
        .getByRole("link", { name: "CFP" })
        .focus();
      await expect.poll(() => navTop(page)).toBe(0);
    });
  });

  test.describe("below 880px, the nav items collapse into a menu", () => {
    test.use({ viewport: { width: 375, height: 800 } });

    test("the nav takes no room: What to Expect is 64px below the video", async ({
      page,
    }) => {
      await page.goto("/");
      const gap = await page.evaluate(() => {
        const hero = document.querySelector("[data-home-nav-pin]")!;
        const first = document.querySelector("#what-to-expect dl")!;
        return (
          first.getBoundingClientRect().top -
          hero.getBoundingClientRect().bottom
        );
      });
      expect(Math.round(gap)).toBe(64);
    });

    test("the nav slides in once the whole video has scrolled past", async ({
      page,
    }) => {
      await page.goto("/");
      await expect.poll(() => navTop(page)).toBe(-75);
      const heroBottom = await page
        .locator("[data-home-nav-pin]")
        .evaluate((el) => el.getBoundingClientRect().bottom + scrollY);

      // Still away with the video's top past the top of the window.
      await page.evaluate((y) => scrollTo(0, y), heroBottom - 10);
      await expect.poll(() => navTop(page)).toBe(-75);

      await page.evaluate((y) => scrollTo(0, y), heroBottom + 10);
      await expect.poll(() => navTop(page)).toBe(0);

      // It stays at the top further down the page.
      await page.evaluate((y) => scrollTo(0, y), heroBottom + 1000);
      await expect.poll(() => navTop(page)).toBe(0);

      await page.evaluate(() => scrollTo(0, 0));
      await expect.poll(() => navTop(page)).toBe(-75);
    });

    test("the menu closes when the nav slides away", async ({ page }) => {
      await page.goto("/");
      await scrollPastHero(page);
      const button = page
        .getByRole("navigation", { name: "Main" })
        .getByRole("button", { name: "Menu" });
      await button.click();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await button.blur();
      await page.evaluate(() => scrollTo(0, 0));
      await expect(button).toHaveAttribute("aria-expanded", "false");
    });

    test("the bar is one row with a menu button", async ({ page }) => {
      await page.goto("/");
      await scrollPastHero(page);
      const nav = page.getByRole("navigation", { name: "Main" });
      await expect(nav.getByRole("button", { name: "Menu" })).toBeVisible();
      await expect(nav.getByRole("link", { name: "CFP" })).toBeHidden();
      expect(Math.round((await nav.boundingBox())!.height)).toBe(75);
    });

    test("the button opens the menu, and Escape closes it", async ({
      page,
    }) => {
      await page.goto("/");
      await scrollPastHero(page);
      const nav = page.getByRole("navigation", { name: "Main" });
      const button = nav.getByRole("button", { name: "Menu" });

      await button.click();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await expect(nav.getByRole("link", { name: "CFP" })).toBeVisible();
      await expect(nav.getByText("About")).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await expect(nav.getByRole("link", { name: "CFP" })).toBeHidden();
      await expect(button).toBeFocused();
    });
  });

  test("at 880px the full nav fits on one line, with no menu button", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 880, height: 900 });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("button", { name: "Menu" })).toBeHidden();
    await expect(nav.getByRole("link", { name: "CFP" })).toBeVisible();
    expect(Math.round((await nav.boundingBox())!.height)).toBe(75);
  });

  test("What to Expect shows the conference at a glance, above the CFP", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.getByRole("region", { name: "What to Expect" });
    await expect(section).toBeVisible();
    await expect(section.locator("dt")).toHaveText([
      "Developers",
      "Days",
      "Speakers",
      "Workshops",
      "Parties",
    ]);
    await expect(section.locator("dd")).toHaveText([
      "600+",
      "2",
      "20+",
      "4",
      "2",
    ]);
    const [expectTop, cfpTop] = await page.evaluate(() =>
      ["#what-to-expect", "#cfp"].map(
        (id) => document.querySelector(id)!.getBoundingClientRect().top,
      ),
    );
    expect(expectTop).toBeLessThan(cfpTop);
  });

  test("Speakers features five Speakers, above the CFP", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("#speakers");
    await expect(
      section.getByRole("heading", { level: 2, name: "Speakers" }),
    ).toBeVisible();
    const cards = section.getByRole("listitem");
    // In alphabetical order by last name.
    await expect(cards.locator("span.font-serif")).toHaveText([
      "Josh Goldberg",
      "Andrea Griffiths",
      "Shruti Kapoor",
      "Laurie Voss",
      "Kevin Whinnery",
    ]);
    await expect(cards.nth(4)).toContainText("Developer Experience Engineer");
    // A logo where there is one; nothing for someone with no company.
    await expect(
      cards.nth(0).getByRole("img", { name: "Sentry" }),
    ).toBeVisible();
    await expect(
      cards.nth(1).getByRole("img", { name: "GitHub" }),
    ).toBeVisible();
    await expect(
      cards.nth(4).getByRole("img", { name: "OpenAI" }),
    ).toBeVisible();
    await expect(cards.nth(2).getByRole("img")).toHaveCount(0);
    await expect(cards.nth(2)).not.toContainText("Independent");
    // No modal yet: the cards aren't buttons or links.
    await expect(section.getByRole("button")).toHaveCount(0);
    await expect(section).toContainText("More speakers to be announced soon.");
    await expect(section.getByRole("link")).toHaveCount(0);
    await expect(page.locator("#cfp")).toContainText(
      "Passionate about the web + AI space? Tell your story",
    );
    const [speakersTop, cfpTop] = await page.evaluate(() =>
      ["#speakers", "#cfp"].map(
        (id) => document.querySelector(id)!.getBoundingClientRect().top,
      ),
    );
    expect(speakersTop).toBeLessThan(cfpTop);
  });

  test("the note sits beside the last card, in the rest of its row", async ({
    page,
  }) => {
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const [card, note] = await page
        .locator(".cjs-featured-speakers > li")
        .evaluateAll((items) =>
          items.slice(-2).map((item) => {
            const { top, left, right } = item.getBoundingClientRect();
            return { top, left, right };
          }),
        );
      const row = await page
        .locator(".cjs-featured-speakers")
        .evaluate((list) => list.getBoundingClientRect().right);
      expect(note.top).toBe(card.top);
      expect(note.left).toBeGreaterThan(card.right);
      expect(Math.round(note.right)).toBe(Math.round(row));
    }
    await expect(page.locator("#speakers")).toContainText(
      "More speakers to be announced soon.",
    );
  });

  test("a Speaker card turns navy on hover, from green", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const card = page.locator("#speakers").getByRole("listitem").first();
    const panel = card.locator(":scope > span").last();
    const navy = "rgb(17, 35, 120)";
    await expect(panel).not.toHaveCSS("background-color", navy);
    await card.hover();
    await expect(panel).toHaveCSS("background-color", navy);
  });

  test("the CFP section rotates past speakers through four tiles", async ({
    page,
  }) => {
    await page.goto("/");
    const grid = page
      .locator("#cfp")
      .getByRole("list", { name: "Past CascadiaJS speakers" });
    const items = grid.getByRole("listitem");
    await expect(items).toHaveCount(4);
    expect(await grid.locator("img:not([data-incoming])").count()).toBe(4);
    await expect(items.first()).toHaveText("Shruti Kapoor");
    await expect(items.nth(1)).toHaveText("Theo");
    // One tile at a time comes out from under the overlay: the first tile,
    // then the second.
    const inColor = grid.locator("li:not([data-overlay])");
    await expect(inColor).toHaveText("Shruti Kapoor");
    await expect(inColor).toHaveText("Theo");
    // Once the second is back under the overlay, the first (not the one
    // just in color) swaps to the next Speaker on the list.
    await expect(items.first()).toHaveText("Bree Hall");
    await expect(items.nth(1)).toHaveText("Theo");
  });

  test("past speakers don't rotate for reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const grid = page
      .locator("#cfp")
      .getByRole("list", { name: "Past CascadiaJS speakers" });
    await page.waitForTimeout(3500);
    await expect(grid.locator("li[data-overlay]")).toHaveCount(0);
    await expect(grid.getByRole("listitem").first()).toHaveText(
      "Shruti Kapoor",
    );
  });

  // The testimonials row overhangs the content column; below 1352px that
  // used to make the page scroll sideways.
  for (const width of [375, 768, 1024, 1280, 1512]) {
    test(`doesn't scroll sideways at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  }
});

/**
 * /tickets uses the home page's chrome, with the green nav fixed to the top
 * of the window, and gates the ticket prices behind a Kit email form.
 */
test.describe("the tickets page", () => {
  test("has the sticky green nav, the headline and the email form", async ({
    page,
  }) => {
    await page.goto("/tickets");
    await expect(page.locator(".cjs-event-nav")).toHaveCount(0);
    await expect(page.locator(".cjs-site-footer")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: "View Ticket Prices" }),
    ).toBeVisible();
    // Kit's script replaces its own tag once it loads, so check the HTML as
    // served (which also keeps the test from depending on kit.com).
    const html = await (await page.request.get("/tickets")).text();
    expect(html).toMatch(
      /class="cjs-kit-signup[^"]*"[^>]*>\s*<script[^>]*data-uid="44b5c8e9d5"/,
    );
  });

  for (const width of [375, 1280]) {
    test(`at ${width}px the nav stays at the top of the window`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("/tickets");
      const nav = page.getByRole("navigation", { name: "Main" });
      const h1 = page.getByRole("heading", { level: 1 });
      // 64px between the nav and the headline.
      const gap = await page.evaluate(
        () =>
          document.querySelector("h1")!.getBoundingClientRect().top -
          document.querySelector(".cjs-home-nav")!.getBoundingClientRect()
            .bottom,
      );
      expect(Math.round(gap)).toBe(64);
      await expect(h1).toBeVisible();

      await page.evaluate(() =>
        scrollTo(0, document.documentElement.scrollHeight),
      );
      await expect
        .poll(() =>
          nav.evaluate((el) => Math.round(el.getBoundingClientRect().top)),
        )
        .toBe(0);
    });
  }

  test("sends people who already signed up to /buy-tickets", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("cksubscribed-44b5c8e9d5", "true"),
    );
    await page.goto("/tickets");
    await expect(page).toHaveURL(/\/buy-tickets$/);
  });
});

/**
 * /buy-tickets (Figma "Interior page - buy-tickets - laptop"): the green nav
 * with a yellow Tickets button, a section bar under it, and the ticket
 * details.
 */
test.describe("the buy-tickets page", () => {
  // During Blind Bird, unless a test sets its own time, so the release on
  // sale doesn't depend on the day the suite runs.
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-11-20T10:00:00-08:00"));
  });

  test("points to scholarships and donations under the Luma checkout", async ({
    page,
  }) => {
    await page.goto("/buy-tickets");
    const line = page.locator("#luma-checkout + p");
    await expect(line).toContainText("Ticket price a barrier?");
    await expect(
      line.getByRole("link", { name: "Apply for an Opportunity Scholarship" }),
    ).toHaveAttribute("href", "/scholarships");
    await expect(
      line.getByRole("link", { name: "Please donate" }),
    ).toHaveAttribute("href", /^https:\/\/donate\.stripe\.com\//);
  });

  test("has the green nav, section bar and ticket details", async ({
    page,
  }) => {
    await page.goto("/buy-tickets");
    await expect(page.locator(".cjs-event-nav")).toHaveCount(0);
    await expect(page.locator(".cjs-site-footer")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: "Tickets" }),
    ).toBeVisible();
    const sectionBar = page.getByRole("navigation", {
      name: "Tickets sections",
    });
    for (const name of ["Release Schedule", "Group Sales"]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
      await expect(sectionBar.getByRole("link", { name })).toBeVisible();
    }
    // The checkout has no heading, only a section bar link.
    await expect(
      page.getByRole("heading", { name: "Buy Tickets" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("region", { name: "Buy Tickets" }),
    ).toBeVisible();
    await expect(
      sectionBar.getByRole("link", { name: "Buy Tickets" }),
    ).toBeVisible();
    await expect(page.getByRole("row")).toHaveCount(5);
    await expect(
      page.getByRole("row", { name: /Blind Bird On sale now/ }),
    ).toBeVisible();
    await expect(
      page.locator(
        "#buy-tickets iframe[title='Buy CascadiaJS 2027 tickets on Luma']",
      ),
    ).toHaveAttribute(
      "src",
      "https://luma.com/embed/event/evt-lnaYPvSZF8EnaHw/simple",
    );
  });

  test("the on-sale card shows the current prices and jumps to the checkout", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto("/buy-tickets");
    const prices = page.getByRole("definition");
    await expect(prices).toHaveText(["$499", "$299"]);
    await expect(page.getByRole("term")).toHaveText(["Blind Bird", "Indie"]);
    await page.getByRole("link", { name: "Get your ticket" }).click();
    await expect
      .poll(() =>
        page
          .locator("#luma-checkout")
          .evaluate((el) => el.getBoundingClientRect().top),
      )
      .toBeGreaterThanOrEqual(122);
    await expect(page.locator("#luma-checkout")).toBeInViewport();
  });

  test("switches to Early Bird when Blind Bird ends, with no redeploy", async ({
    page,
  }) => {
    const onSaleRows = page.getByRole("row", { name: /On sale now/ });

    // The last minute of Blind Bird.
    await page.clock.setFixedTime(new Date("2026-11-22T23:59:00-08:00"));
    await page.goto("/buy-tickets");
    await expect(page.getByRole("term")).toHaveText(["Blind Bird", "Indie"]);
    await expect(page.getByRole("definition")).toHaveText(["$499", "$299"]);
    await expect(onSaleRows).toHaveCount(1);
    await expect(onSaleRows).toHaveAccessibleName(/^Blind Bird/);

    // Midnight Pacific: Early Bird.
    await page.clock.setFixedTime(new Date("2026-11-23T00:00:00-08:00"));
    await page.reload();
    await expect(page.getByRole("term")).toHaveText(["Early Bird", "Indie"]);
    await expect(page.getByRole("definition")).toHaveText(["$599", "$399"]);
    await expect(onSaleRows).toHaveCount(1);
    await expect(onSaleRows).toHaveAccessibleName(/^Early Bird/);
  });

  test("a section link lands below both bars", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto("/buy-tickets");
    await page
      .getByRole("navigation", { name: "Tickets sections" })
      .getByRole("link", { name: "Group Sales" })
      .click();
    await expect
      .poll(() =>
        page.evaluate(() => ({
          nav: document.querySelector(".cjs-home-nav")!.getBoundingClientRect()
            .top,
          bar: document
            .querySelector(".cjs-page-subnav")!
            .getBoundingClientRect().bottom,
          section: document
            .querySelector("#group-sales")!
            .getBoundingClientRect().top,
        })),
      )
      .toMatchObject({ nav: 0, bar: 122 });
    const sectionTop = await page
      .locator("#group-sales")
      .evaluate((el) => el.getBoundingClientRect().top);
    expect(sectionTop).toBeGreaterThanOrEqual(122);
  });

  test("the section bar's links all fit on a 360px phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/buy-tickets");
    const row = page.locator(".cjs-page-subnav > div");
    const { scrollWidth, clientWidth } = await row.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    await expect(
      page.getByRole("link", { name: "Group Sales" }).first(),
    ).toBeInViewport({ ratio: 1 });
  });

  test("doesn't scroll sideways at 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/buy-tickets");
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});

/**
 * /next-steps/attendees: an interior page on InteriorLayout, like
 * /buy-tickets.
 */
test.describe("the attendee next steps page", () => {
  test("has the interior chrome and the community links", async ({ page }) => {
    await page.goto("/next-steps/attendees");
    await expect(page).toHaveTitle(/^Next Steps \| CascadiaJS 2027/);
    await expect(page.locator(".cjs-event-nav")).toHaveCount(0);
    await expect(page.locator(".cjs-site-footer")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: "Next Steps" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Connect With Our Community",
      }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Next Steps sections" })
        .getByRole("link", { name: "Connect With Our Community" }),
    ).toHaveAttribute("href", "#connect-with-our-community");
    const section = page.locator("#connect-with-our-community");
    for (const [name, href] of [
      ["Discord Community", "https://discord.gg/kkYR86GM29"],
      ["Bluesky", "https://bsky.app/profile/cascadiajs.com"],
      ["LinkedIn", "https://www.linkedin.com/showcase/cascadiajs"],
      ["Twitter", "https://twitter.com/CascadiaJS"],
      ["YouTube", "https://www.youtube.com/@cascadiajs"],
    ]) {
      await expect(section.getByRole("link", { name })).toHaveAttribute(
        "href",
        href,
      );
    }
  });

  test("starts with Refer a Friend, linking to the Luma event page", async ({
    page,
  }) => {
    await page.goto("/next-steps/attendees");
    await expect(page.locator("main section h2")).toHaveText([
      "Refer a Friend and Earn $50",
      "Book Travel & Lodging",
      "Connect With Our Community",
    ]);
    await expect(
      page
        .getByRole("navigation", { name: "Next Steps sections" })
        .getByRole("link", { name: "Refer a Friend and Earn $50" }),
    ).toHaveAttribute("href", "#refer-a-friend");
    await expect(
      page
        .locator("#refer-a-friend")
        .getByRole("link", { name: "Luma event page" }),
    ).toHaveAttribute("href", "https://luma.com/cascadiajs-2027");
  });

  test("has Book Travel & Lodging, linking to /travel", async ({ page }) => {
    await page.goto("/next-steps/attendees");
    await expect(
      page
        .getByRole("navigation", { name: "Next Steps sections" })
        .getByRole("link", { name: "Book Travel & Lodging" }),
    ).toHaveAttribute("href", "#book-travel-and-lodging");
    await expect(
      page
        .locator("#book-travel-and-lodging")
        .getByRole("link", { name: "Travel Guide" }),
    ).toHaveAttribute("href", "/travel");
  });
});

/**
 * /sponsor: the sponsor brochure gate, on the same EmailGateLayout as
 * /tickets, with the brochure's Kit form.
 */
test.describe("the sponsor brochure page", () => {
  test("has the sticky green nav, the headline and the brochure form", async ({
    page,
  }) => {
    await page.goto("/sponsor");
    await expect(page).toHaveTitle(/^Request Sponsor Brochure \| CascadiaJS/);
    await expect(page.locator(".cjs-event-nav")).toHaveCount(0);
    await expect(page.locator(".cjs-home-nav[data-sticky]")).toHaveCount(1);
    await expect(page.locator(".cjs-site-footer")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: "Request Sponsor Brochure" }),
    ).toBeVisible();
    // As on /tickets, check the HTML as served: Kit's script replaces its tag.
    const html = await (await page.request.get("/sponsor")).text();
    expect(html).toMatch(
      /class="cjs-kit-signup[^"]*"[^>]*>\s*<script[^>]*data-uid="8371f9bcf5"/,
    );
  });

  test("sends people who already requested it to /sponsorships", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("cksubscribed-8371f9bcf5", "true"),
    );
    await page.goto("/sponsor");
    await expect(page).toHaveURL(/\/sponsorships$/);
  });
});

/** /sponsorships, the sponsor brochure, on the /buy-tickets template. */
test.describe("the sponsorship brochure page", () => {
  test("shows how many Gold packages, Workshops and Lightning Talks are left", async ({
    page,
  }) => {
    await page.goto("/sponsorships");
    const packages = page.getByRole("region", { name: "Sponsorship packages" });
    await expect(
      packages.getByRole("row", { name: /^Quantity/ }).getByRole("cell"),
    ).toHaveText(["1", "1", "12 11 left", "Multiple", "Multiple", "Unlimited"]);
    const addOns = page.locator("#add-ons").getByRole("listitem");
    await expect(addOns.filter({ hasText: "Workshop" }).first()).toContainText(
      "3 left",
    );
    await expect(addOns.filter({ hasText: "Lightning Talk" })).toContainText(
      "3 left",
    );
  });

  test("has the interior chrome, the offer card and its sections", async ({
    page,
  }) => {
    await page.goto("/sponsorships");
    await expect(page.locator(".cjs-site-footer")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: "Sponsorships" }),
    ).toBeVisible();
    await expect(
      page.getByText("CascadiaJS 2027", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Super Early Bird: 30% off until Dec 31, 2026"),
    ).toBeVisible();
    const sectionBar = page.getByRole("navigation", {
      name: "Sponsorships sections",
    });
    for (const [label, heading] of [
      ["Audience", "Audience"],
      ["Packages", "Packages"],
      ["Add-Ons", "Speaking & Workshop Add-Ons"],
      ["Contact", "Build Your Package"],
    ]) {
      await expect(sectionBar.getByRole("link", { name: label })).toBeVisible();
      await expect(
        page.getByRole("heading", { level: 2, name: heading }),
      ).toBeVisible();
    }
    await expect(page.getByRole("heading", { name: "About" })).toHaveCount(0);
    for (const heading of [
      "Connect with Developers Building the Future of Web and AI",
      "Additional Sponsorship Opportunities",
    ]) {
      await expect(
        page.getByRole("heading", { level: 2, name: heading }),
      ).toBeVisible();
    }
    await expect(
      page.getByText("30% off until Dec 31, 2026", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /See packages/ }),
    ).toHaveAttribute("href", "#packages");
    // Its own navy bar: the logo and a booking button, no site links.
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link")).toHaveText(["", "Book a time to talk"]);
    await expect(nav).toHaveCSS("background-color", "rgb(17, 35, 120)");
    await expect(nav).toContainText("June 7-8, 2027");
    await expect(nav).toContainText("Seattle Convention Center");
    const packages = page.getByRole("region", { name: "Sponsorship packages" });
    await expect(packages.getByRole("columnheader")).toHaveText([
      "Diamond",
      "Platinum",
      "Gold",
      "Silver",
      "Bronze",
      "Community",
    ]);
    await expect(
      page.getByRole("list", { name: "Past sponsors" }).getByRole("img"),
    ).toHaveCount(20);
    await expect(
      page.locator("#testimonials [data-show] > div:not([hidden])"),
    ).toHaveCount(4);
    // Picked from the sponsors' own set, not the home page's.
    await expect(page.locator("#testimonials [data-show] > div")).toHaveCount(
      4,
    );
  });

  test("doesn't scroll sideways at 375px, and its section bar fits", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/sponsorships");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBe(0);
    const barOverflow = await page
      .locator(".cjs-page-subnav > div")
      .evaluate((bar) => bar.scrollWidth - bar.clientWidth);
    expect(barOverflow).toBe(0);
  });
});

/** /about, on the /buy-tickets template (InteriorLayout). */
test.describe("the about page", () => {
  test("has the green nav, section bar, sections, Organizers and past Events", async ({
    page,
  }) => {
    await page.goto("/about");
    await expect(page.locator(".cjs-site-footer")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: "About" }),
    ).toBeVisible();
    const sectionBar = page.getByRole("navigation", {
      name: "About sections",
    });
    for (const name of [
      "Organizers",
      "Local Communities",
      "Past Events",
      "Contact",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
      await expect(sectionBar.getByRole("link", { name })).toBeVisible();
    }
    const organizers = page.locator("#organizers li");
    await expect(organizers).toHaveCount(3);
    await expect(organizers.first()).toContainText("Carter Rabasa");
    await expect(organizers.nth(0)).toContainText("Organizer");
    await expect(organizers.nth(1)).toContainText("Carrie Rabasa");
    await expect(organizers.nth(1)).not.toContainText("Co-Organizer");
    await expect(
      page.getByRole("link", { name: "CascadiaJS 2026" }),
    ).toHaveAttribute("href", "/2026");
    await expect(page.locator("#past-events li")).toHaveCount(13);
    await expect(
      page.getByRole("link", { name: "CascadiaJS 2012" }),
    ).toHaveAttribute("href", "https://2012.cascadiajs.com");
    await expect(page.locator("#local-communities h3")).toHaveText([
      "SeattleJS",
      "Seattle Code & Coffee",
      "VanJS",
      "ATProto PDX",
    ]);
    await expect(page.locator("#local-communities li a")).toHaveCount(8);
  });

  test("doesn't scroll sideways at 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/about");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBe(0);
  });
});

/** /travel, on the interior page template, with the 2026 travel content. */
test.describe("the travel page", () => {
  test("has the green nav, section bar, sections and the partner hotel", async ({
    page,
  }) => {
    await page.goto("/travel");
    await expect(page.locator(".cjs-site-footer")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: "Travel" }),
    ).toBeVisible();
    const sectionBar = page.getByRole("navigation", {
      name: "Travel sections",
    });
    for (const name of ["Lodging", "Getting Here", "Traveling to the USA"]) {
      await expect(sectionBar.getByRole("link", { name })).toBeVisible();
    }
    for (const name of [
      "Traveling to the USA",
      "Getting to CascadiaJS in Seattle, WA",
      "Lodging",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(
      page.getByRole("heading", { level: 3, name: "Grand Hyatt Seattle" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Book Grand Hyatt Seattle" }),
    ).toHaveAttribute(
      "href",
      "https://www.hyatt.com/events/en-US/group-booking/SEAGH/35805055/G-CDJS",
    );
  });

  test("doesn't scroll sideways at 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/travel");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBe(0);
  });
});

/** /attend, on the interior page template. */
test.describe("the attend page", () => {
  test("has the green nav, section bar and sections, and links to /travel", async ({
    page,
  }) => {
    await page.goto("/attend");
    await expect(page.locator(".cjs-site-footer")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { level: 1, name: "Attend" }),
    ).toBeVisible();
    const sectionBar = page.getByRole("navigation", {
      name: "Attend sections",
    });
    for (const name of [
      "Code of Conduct",
      "Venue",
      "Travel & Lodging",
      "Scholarship Program",
    ]) {
      await expect(sectionBar.getByRole("link", { name })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(
      page.getByRole("link", { name: "Travel Guide" }),
    ).toHaveAttribute("href", "/travel");
    await expect(
      page.getByRole("link", {
        name: "Scholarship requirements and how to apply",
      }),
    ).toHaveAttribute("href", "/scholarships");
  });

  test("doesn't scroll sideways at 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/attend");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBe(0);
  });
});

/** /schedule, on the interior page template. */
test.describe("the schedule page", () => {
  test("has the interior chrome, not the Event nav", async ({ page }) => {
    await page.goto("/schedule");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".cjs-event-nav")).toHaveCount(0);
    await expect(page.locator(".cjs-past-event-banner")).toHaveCount(0);
    await expect(page.locator(".cjs-site-footer")).toHaveCount(1);
  });

  test("outlines each day, with the section bar linking to them", async ({
    page,
  }) => {
    await page.goto("/schedule");
    const days = page.locator(".cjs-schedule-day");
    await expect(days.getByRole("heading", { level: 2 })).toHaveText([
      "Sunday, June 6",
      "Monday, June 7",
      "Tuesday, June 8",
    ]);
    for (const id of await days.evaluateAll((sections) =>
      sections.map((section) => section.id),
    )) {
      await expect(page.locator(`a[href="#${id}"]`).first()).toBeAttached();
    }
    await expect(days.first()).toContainText("5:30pm – 8:30pm");
    await expect(days.nth(1)).toContainText("Finneran Ballroom 3");
  });
});

/** /scholarships, on the interior page template. */
test.describe("the scholarships page", () => {
  test("has the section bar and sections, with the 2027 dates", async ({
    page,
  }) => {
    await page.goto("/scholarships");
    await expect(
      page.getByRole("heading", { level: 1, name: "Opportunity Scholarships" }),
    ).toBeVisible();
    const sectionBar = page.getByRole("navigation", {
      name: "Opportunity Scholarships sections",
    });
    for (const name of [
      "Requirements",
      "How It Works",
      "Support the Program",
    ]) {
      await expect(sectionBar.getByRole("link", { name })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(page.locator("#requirements")).toContainText("June 7 and 8");
    await expect(page.locator("#how-it-works")).toContainText(
      "Apply for a Scholarship by April 29, 2027.",
    );
    await expect(page.getByRole("link", { name: "Donate" })).toHaveAttribute(
      "href",
      /^https:\/\/donate\.stripe\.com\//,
    );
    await expect(
      page.getByRole("link", { name: "Apply for a Scholarship" }),
    ).toHaveCount(2);
    for (const apply of await page
      .getByRole("link", { name: "Apply for a Scholarship" })
      .all()) {
      await expect(apply).toHaveAttribute(
        "href",
        /^https:\/\/docs\.google\.com\/forms\//,
      );
    }
  });
});

/**
 * The 2027 pages are mist behind everything, so a short one has no band of
 * the older pages' cream between its content and the footer.
 */
test.describe("the page background", () => {
  const bodyBackground = (page: Page) =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  for (const path of [
    "/",
    "/tickets",
    "/about",
    "/travel",
    "/attend",
    "/schedule",
    "/scholarships",
  ]) {
    test(`${path} is mist`, async ({ page }) => {
      await page.goto(path);
      expect(await bodyBackground(page)).toBe("rgb(245, 250, 248)");
    });
  }

  test("an older page keeps its cream", async ({ page }) => {
    await page.goto("/2026");
    expect(await bodyBackground(page)).toBe("rgb(255, 251, 235)");
  });
});

test.describe("the home page's 2027 Sponsors", () => {
  test("sits above Testimonials, with Expo under Gold linking to its site", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator("#sponsors");
    await expect(
      section.getByRole("heading", { level: 2, name: "2027 Sponsors" }),
    ).toBeVisible();
    // Only tiers with Sponsors show: just Gold for now.
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "Gold",
    ]);
    const expo = section.getByRole("link", { name: "Expo" });
    await expect(expo).toHaveAttribute("href", "https://www.expo.dev");
    await expect(expo).toHaveAttribute("target", "_blank");
    await expect(expo.getByRole("img", { name: "Expo" })).toBeVisible();
    await expect(section.getByRole("link")).toHaveCount(1);

    // Right above Testimonials.
    const headings = (
      await page.getByRole("heading", { level: 2 }).allTextContents()
    ).map((text) => text.trim());
    expect(headings.indexOf("Testimonials")).toBe(
      headings.indexOf("2027 Sponsors") + 1,
    );
  });
});
