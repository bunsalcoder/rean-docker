/**
 * Load the browser handbook helpers in Node so generators share one splitter.
 * guide.js stays an IIFE for the static site (no bundler).
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, "../..");
export const GUIDE_JS = path.join(ROOT, "web/assets/js/guide.js");
export const ROUTES_JSON = path.join(ROOT, "web/assets/routes.json");

export function loadReanGuide(guideJsPath = GUIDE_JS) {
  const window = {};
  const sandbox = { window, console };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(guideJsPath, "utf8"), sandbox, {
    filename: "guide.js",
  });
  const guide = sandbox.window.ReanGuide;
  if (!guide?.splitSections || !guide?.chapterSummary || !guide?.matchCalloutLabel) {
    throw new Error(
      "guide.js did not export ReanGuide.splitSections / chapterSummary / matchCalloutLabel"
    );
  }
  return guide;
}

export function loadRoutes(routesPath = ROUTES_JSON) {
  return JSON.parse(fs.readFileSync(routesPath, "utf8"));
}

/** Same matchers the reader builds from routes.json / routes.js. */
export function chapterMatchersFromRoutes(chapters) {
  return (chapters || []).map((ch) => {
    const id = String(ch.id);
    const source = ch.match || (/^\d+$/.test(id) ? `^## ${id}\\. ` : null);
    if (!source) throw new Error(`Chapter ${id} needs match in routes.json`);
    return { id, match: new RegExp(source, "m") };
  });
}

export function splitGuide(markdown, chapters, opts = {}) {
  return loadReanGuide().splitSections(
    markdown,
    chapterMatchersFromRoutes(chapters),
    opts
  );
}

/** Interactive reader + crawlable pages: clip How to use at the TOC, drop the H2. */
export function splitGuideForReader(markdown, chapters) {
  return splitGuide(markdown, chapters, {
    clipIntroAtToc: true,
    stripLeadingHeading: true,
  });
}

/** Search documents keep the heading text and the table of contents. */
export function splitGuideForSearch(markdown, chapters) {
  return splitGuide(markdown, chapters);
}
