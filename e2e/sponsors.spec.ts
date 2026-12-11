import { test, expect } from "@playwright/test";
import { FEATURED_EVENT } from "@shared/site-defaults";

test("an unknown Sponsor slug returns 404", async ({ request }) => {
  const response = await request.get(
    `/${FEATURED_EVENT}/sponsors/no-such-sponsor`,
  );
  expect(response.status()).toBe(404);
});

test("the Featured Event's Sponsors get no Sponsor page", async ({
  request,
}) => {
  const sponsors: { id: string; events: string[] }[] = (
    await import("../src/shared/data/sponsors.json", { with: { type: "json" } })
  ).default;
  const featured = sponsors.filter((s) => s.events.includes(FEATURED_EVENT));
  for (const { id } of featured) {
    const response = await request.get(`/${FEATURED_EVENT}/sponsors/${id}`);
    expect(response.status(), id).toBe(404);
  }
});
