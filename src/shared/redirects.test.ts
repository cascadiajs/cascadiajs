import { describe, expect, test } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { FEATURED_EVENT } from "./site-defaults";

/**
 * `public/_redirects` sends every Featured Event URL under `/<year>` home, and
 * a past Event's missing page to the root page of the same name, else home.
 * These checks keep the rules in step with the root pages.
 */

interface Rule {
  from: string;
  to: string;
  status: string;
}

const rules: Rule[] = readFileSync("public/_redirects", "utf8")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => {
    const [from, to, status] = line.split(/\s+/);
    return { from, to, status };
  });

/** The first rule that matches a path, as Netlify picks it. */
function match(path: string): Rule | undefined {
  return rules.find((rule) =>
    rule.from.endsWith("/*")
      ? path.startsWith(rule.from.slice(0, -1))
      : rule.from === path,
  );
}

const ROUTE_FILE = /\.(astro|mdx?)$/;

/** Root pages: top-level page files, root content pages, and folders with an index route. */
function rootPages(): string[] {
  const pages = new Set<string>();
  for (const file of readdirSync("src/pages")) {
    const name = file.replace(ROUTE_FILE, "");
    if (ROUTE_FILE.test(file) && !/^(index|404|\[)/.test(name)) {
      pages.add(name);
    }
  }
  for (const file of readdirSync("src/content/markdown")) {
    if (ROUTE_FILE.test(file)) {
      pages.add(file.replace(ROUTE_FILE, ""));
    }
  }
  for (const file of readdirSync("src/pages/next-steps")) {
    pages.add(`next-steps/${file.replace(ROUTE_FILE, "")}`);
  }
  if (existsSync("src/pages/blog")) {
    pages.add("blog");
  }
  return [...pages].sort();
}

const FIRST_PAST_EVENT_ON_THIS_SITE = 2024;
const pastYears = Array.from(
  { length: Number(FEATURED_EVENT) - FIRST_PAST_EVENT_ON_THIS_SITE },
  (_, i) => String(FIRST_PAST_EVENT_ON_THIS_SITE + i),
);

describe("public/_redirects", () => {
  test("sends every Featured Event URL under its year home", () => {
    for (const path of [
      `/${FEATURED_EVENT}`,
      `/${FEATURED_EVENT}/cfp`,
      `/${FEATURED_EVENT}/talks/a-talk`,
    ]) {
      expect(match(path), path).toMatchObject({ to: "/", status: "301" });
    }
  });

  test("sends a past Event's missing page to the root page of the same name", () => {
    const pages = rootPages();
    expect(pages.length).toBeGreaterThan(0);
    for (const year of pastYears) {
      for (const page of pages) {
        const path = `/${year}/${page}`;
        expect(match(path), path).toMatchObject({ to: `/${page}` });
      }
    }
  });

  test("sends any other missing page of a past Event home", () => {
    for (const year of pastYears) {
      for (const path of [`/${year}/cfp`, `/${year}/sponsors/a-sponsor`]) {
        expect(match(path), path).toMatchObject({ to: "/", status: "301" });
      }
    }
  });

  test("forces no catch-all, so pages that exist are still served", () => {
    for (const rule of rules.filter((r) => r.from.endsWith("/*"))) {
      expect(rule.status, rule.from).toBe("301");
    }
  });
});
