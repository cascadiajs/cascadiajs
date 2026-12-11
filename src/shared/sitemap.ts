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
];

/**
 * Pages that are still built but forced to 301 elsewhere in
 * `public/_redirects` (a `301!` rule), so search engines never see them.
 */
export const REDIRECTED_PAGES = ["/2026/attend", "/2026/schedule"];

/** Whether a page (its full URL) belongs in the sitemap. */
export function inSitemap(url: string): boolean {
  const path = new URL(url).pathname.replace(/\/$/, "");
  // /blog/search is on-demand and never indexed through the sitemap.
  if (
    path.startsWith("/admin") ||
    path === "/blog/search" ||
    REDIRECTED_PAGES.includes(path)
  ) {
    return false;
  }
  const [, year, page] = path.match(/^\/(\d{4})\/([^/]+)/) ?? [];
  return !(year && isPastEvent(year) && PAST_EVENT_SIGNUP_PAGES.includes(page));
}
