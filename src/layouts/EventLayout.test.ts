import { expect, test, vi } from "vitest";
import { render, tags } from "@shared/test-render";
import EventLayout from "./EventLayout.astro";
import { FEATURED_EVENT } from "@shared/site-defaults";

vi.mock("@shared/data/events", () => ({
  getEventConfig: (year: string) => ({
    year,
    logo: "/events/sample/images/test-photo.png",
    ogImage: "/share.png",
    ogDescription: "An Event",
    nav: [{ label: "Tickets", href: `/${year}/tickets` }],
  }),
}));

test("EventLayout shows the EventNav and not the site header navigation", async () => {
  const html = await render(EventLayout, {
    props: { year: "2099", title: "A page" },
  });
  expect(html).toContain("cjs-event-nav");
  expect(tags(html, "a").map((a) => a.attrs.href)).toContain("/2099/tickets");
  expect(tags(html, "a").some((a) => a.attrs.id === "logo")).toBe(false);
  expect(html).not.toContain("Newsletter");
});

test("a past Event's pages start with PastEventBanner, linked to the home page", async () => {
  const html = await render(EventLayout, {
    props: { year: String(Number(FEATURED_EVENT) - 1), title: "A page" },
  });
  const header = html.slice(html.indexOf('<header class="cjs-site-header'));
  expect(header).toMatch(/^<header[^>]*>\s*<div class="cjs-past-event-banner/);
  const banner = html.slice(html.indexOf("cjs-past-event-banner"));
  expect(tags(banner, "a")[0].attrs.href).toBe("/");
  expect(html).toContain("<title>A page (Past Event)</title>");
});

test("the Featured Event's pages have no PastEventBanner", async () => {
  const html = await render(EventLayout, {
    props: { year: FEATURED_EVENT, title: "A page" },
  });
  expect(html).not.toContain("cjs-past-event-banner");
  expect(html).toContain("<title>A page</title>");
});
