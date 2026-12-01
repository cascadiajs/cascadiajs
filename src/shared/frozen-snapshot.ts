/**
 * A Frozen Snapshot's captured HTML, cut into the parts FrozenSnapshotLayout
 * renders around the site's own SiteFooter: the head's contents, and the
 * body's contents with the captured footer taken out.
 */
export interface SnapshotParts {
  head: string;
  body: string;
}

/** The captured legacy footer: the first `<footer>` inside `<main-footer>`. */
const LEGACY_FOOTER = /(<main-footer[^>]*>[\s\S]*?)<footer>[\s\S]*?<\/footer>/;

export function splitSnapshot(html: string): SnapshotParts {
  const head = html.match(/<head>([\s\S]*)<\/head>/);
  const body = html.match(/<body>([\s\S]*)<\/body>/);
  if (!head || !body) {
    throw new Error("Frozen Snapshot has no <head> or <body>");
  }
  if (!LEGACY_FOOTER.test(body[1])) {
    throw new Error("Frozen Snapshot has no <footer> in <main-footer>");
  }
  return {
    head: head[1],
    body: body[1].replace(LEGACY_FOOTER, "$1"),
  };
}
