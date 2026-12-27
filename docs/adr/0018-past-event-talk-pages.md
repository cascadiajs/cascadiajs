# Past Events Keep Their Talk Pages

A past Event's Talk pages are served again at their legacy URLs (`/2024/talks/<slug>`, `/2025/talks/<slug>`), so links shared in slides, posts and video descriptions keep working. Each year has one route, `src/pages/<year>/talks/[slug].astro`, which reads that year's Talks from a page-local `_talks.json` beside it. The Talks are copied once from the legacy data and then left alone. The Speaker details are the exception: at the organizers' request they are kept current (company, location and links as they are today, not as they were at the Event), the same as for live Events in `people.json`. The Speaker cards on the year's Frozen Snapshot link to these pages again, as they did on the legacy site.

This stays inside ADR-0008. The Talks are a past Event's content, which never changes again, so they belong to the Event's own pages, not to `src/shared/data/` or a Collection (ADR-0013 keeps those for live Events). A `_`-prefixed file next to the route is the same move as `_snapshot.html`: the page owns its content, and Astro does not route the file. Speakers are copied inline into each Talk rather than added to `people.json` (ADR-0017 excludes past Events), and their photos stay in the capture's asset folder (`public/images/events/<year>/speakers/`).

The page is rendered on `Layout` and `SimplePage`, the site's chrome, with `pastEvent` set. Its body (the abstract, the video and the Speaker block) is written out in the page, not rendered through `TalkBody` or `PersonDetail`, so a change to a live Event's components cannot change a finished Event's pages.

## Considered Options

- **Redirect old Talk URLs to the year's page.** No content to keep, but a visitor following a link to a Talk lands on a page that does not mention it.
- **Capture each legacy Talk page as its own snapshot.** Closest to the original, but forty-odd copies of the same page chrome, and the legacy site is no longer running to capture from.
- **Talks in `src/shared/data/<year>/talks.json` read through a Collection.** Rejected by ADR-0008 and ADR-0013: it presents finished content as a live dataset.

## Consequences

The Talks come from different sources each year, and each `_talks.json` records the result, not the source. For 2025, the legacy `shared/data/2025/talks.json` had every Talk and Speaker, and the two videos that were posted by then. For 2024, the legacy `talks.json` lists only which Speakers spoke, so the slugs, titles and abstracts come from the attributes on the 2024 capture's own `<talks-item>` elements, the Speaker details from the legacy `speakers.json` (or the Speaker's card when they are not in it), and the video ids from the CascadiaJS 2024 YouTube playlist. The 2024 slugs match the legacy share images.

The two routes are copies of each other, one per year, as ADR-0008 prefers to coupling two finished Events to one component.

The `talkPages` option of `describeFrozenSnapshot` checks that every Speaker card links to a Talk page and that each of those pages renders.

The Speaker cards inside the Frozen Snapshots (`/2024`, `/2025`) are part of the captures, so they still show each Speaker's company and location as the Event listed them. Only the Talk pages show current details.
