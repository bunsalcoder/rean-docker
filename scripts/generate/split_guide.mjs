#!/usr/bin/env node
/**
 * Print handbook sections as JSON using the shared ReanGuide splitter.
 *   node scripts/generate/split_guide.mjs search|reader <guide.md>
 */
import fs from "node:fs";
import {
  loadReanGuide,
  loadRoutes,
  chapterMatchersFromRoutes,
} from "../lib/guide_runtime.mjs";

const mode = process.argv[2];
const file = process.argv[3];
if (!mode || !file || (mode !== "search" && mode !== "reader")) {
  console.error("Usage: node scripts/generate/split_guide.mjs search|reader <guide.md>");
  process.exit(2);
}

const Guide = loadReanGuide();
const routes = loadRoutes();
const markdown = fs.readFileSync(file, "utf8");
const opts =
  mode === "reader"
    ? { clipIntroAtToc: true, stripLeadingHeading: true }
    : {};
const sections = Guide.splitSections(
  markdown,
  chapterMatchersFromRoutes(routes.chapters),
  opts
).map(({ id, body }) => ({ id, body }));

process.stdout.write(`${JSON.stringify(sections)}\n`);
