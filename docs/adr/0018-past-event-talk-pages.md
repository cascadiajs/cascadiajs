# Past Events Keep Their Talk Pages

A past Event's Talk pages are served again at their legacy URLs (`/2025/talks/<slug>`), so links shared in slides, posts and video descriptions keep working. Each year has one route, `src/pages/<year>/talks/[slug].astro`, which reads that year's Talks from a page-local `_talks.json` beside it. The file is copied once from the legacy dataset and then left alone. The Speaker cards on the year's Frozen Snapshot link to these pages again, as they did on the legacy site.

This stays inside ADR-0008. The Talks are a past Event's content, which never changes again, so they belong to the Event's own pages, not to `src/shared/data/` or a Collection (ADR-0013 keeps those for live Events). A `_`-prefixed file next to the route is the same move as `_snapshot.html`: the page owns its content, and Astro does not route the file. Speakers are copied inline into each Talk rather than added to `people.json` (ADR-0017 excludes past Events), and their photos stay in the capture's asset folder (`public/images/events/<year>/speakers/`).

The page is rendered on `Layout` and `SimplePage`, the site's chrome, with `pastEvent` set. Its body (the abstract, the video and the Speaker block) is written out in the page, not rendered through `TalkBody` or `PersonDetail`, so a change to a live Event's components cannot change a finished Event's pages.

## Considered Options

- **Redirect old Talk URLs to the year's page.** No content to keep, but a visitor following a link to a Talk lands on a page that does not mention it.
- **Capture each legacy Talk page as its own snapshot.** Closest to the original, but forty-odd copies of the same page chrome, and the legacy site is no longer running to capture from.
- **Talks in `src/shared/data/<year>/talks.json` read through a Collection.** Rejected by ADR-0008 and ADR-0013: it presents finished content as a live dataset.

## Consequences

The 2025 Talks are restored. The 2024 Talks are not yet: the legacy repo holds only which Speakers spoke at 2024, not the Talks' titles, slugs or abstracts, which lived in the legacy database. Restoring them takes a 2024 `_talks.json` with the same shape, a copy of the 2025 route, and `talkPages: true` in `e2e/2024.spec.ts`.

The `talkPages` option of `describeFrozenSnapshot` checks that every Speaker card links to a Talk page and that each of those pages renders.
