import { isPastEvent } from "./site-defaults";

/**
 * A past Event's pages for signing up or planning a visit, by path under
 * `/<year>/`. They stay up, but once the Event is over they're left out of
 * the sitemap, so search engines find its archive (the landing page, Talks,
 * schedule, Sponsors) instead.
 */
const PAST_EVENT_SIGNUP_PAGES = [
  "buy-tickets",
  "sponsor",
  "sponsorships",
  "cfp",
  "boss-letter",
  "childcare",
  "meals",
  "scholarships",
  "next-steps",
  // /2026/attend 301s to /attend (public/_redirects), so it isn't indexed.
  "attend",
];

/** Whether a page (its full URL) belongs in the sitemap. */
export function inSitemap(url: string): boolean {
  const path = new URL(url).pathname.replace(/\/$/, "");
  // /blog/search is on-demand and never indexed through the sitemap.
  if (path.startsWith("/admin") || path === "/blog/search") {
    return false;
  }
  const [, year, page] = path.match(/^\/(\d{4})\/([^/]+)/) ?? [];
  return !(year && isPastEvent(year) && PAST_EVENT_SIGNUP_PAGES.includes(page));
}
