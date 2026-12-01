import { describe, expect, test } from "vitest";
import { splitSnapshot } from "./frozen-snapshot";

const CAPTURE = `<!DOCTYPE html><html lang="en"><head><title>2025</title></head>
<body><page-2025><main-layout><main>Talks</main>
<main-footer enhanced="✨">
  <footer><h2>Past Events</h2></footer>
  <section id="scripts"><script src="/x.js"></script></section>
</main-footer></main-layout></page-2025></body></html>`;

describe("splitSnapshot", () => {
  test("returns the head's contents", () => {
    expect(splitSnapshot(CAPTURE).head).toBe("<title>2025</title>");
  });

  test("returns the body without the captured footer, keeping its scripts", () => {
    const { body } = splitSnapshot(CAPTURE);
    expect(body).toContain("<main>Talks</main>");
    expect(body).not.toContain("<footer>");
    expect(body).not.toContain("Past Events");
    expect(body).toContain('<section id="scripts">');
    expect(body.trim().endsWith("</page-2025>")).toBe(true);
  });

  test("throws when the capture has no footer to replace", () => {
    expect(() =>
      splitSnapshot("<html><head></head><body><main></main></body></html>"),
    ).toThrow(/no <footer>/);
  });
});
