import { describe, expect, test } from "vitest";
import { inSitemap } from "./sitemap";
import { FEATURED_EVENT } from "./site-defaults";

const PAST = String(Number(FEATURED_EVENT) - 1);
const url = (path: string) => `https://cascadiajs.com${path}`;

describe("inSitemap", () => {
  test("keeps a past Event's archive", () => {
    for (const path of [
      `/${PAST}`,
      `/${PAST}/schedule`,
      `/${PAST}/talks/a-talk`,
      `/${PAST}/sponsors/a-sponsor`,
    ]) {
      expect(inSitemap(url(path)), path).toBe(true);
    }
  });

  test("leaves out a past Event's sign-up and planning pages", () => {
    for (const path of [
      `/${PAST}/buy-tickets`,
      `/${PAST}/sponsorships`,
      `/${PAST}/cfp`,
      `/${PAST}/childcare/`,
      `/${PAST}/next-steps/attendees`,
      `/${PAST}/attend`,
    ]) {
      expect(inSitemap(url(path)), path).toBe(false);
    }
  });

  test("keeps the Featured Event's pages of the same names", () => {
    expect(inSitemap(url(`/${FEATURED_EVENT}/buy-tickets`))).toBe(true);
    expect(inSitemap(url("/buy-tickets"))).toBe(true);
    expect(inSitemap(url("/next-steps/attendees"))).toBe(true);
  });

  test("leaves out /admin and /blog/search", () => {
    expect(inSitemap(url("/admin/x"))).toBe(false);
    expect(inSitemap(url("/blog/search"))).toBe(false);
    expect(inSitemap(url("/blog"))).toBe(true);
  });
});
