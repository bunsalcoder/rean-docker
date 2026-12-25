#!/usr/bin/env node
/**
 * Node smoke tests for shared guide/checklist helpers (no browser deps).
 * Loads web/assets/js/guide.js in a minimal window shim.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "../..");
const GUIDE_JS = join(ROOT, "web/assets/js/guide.js");
const ROUTES_JSON = join(ROOT, "web/assets/routes.json");

let fail = 0;

function assert(cond, msg) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    fail = 1;
  } else {
    console.log(`OK:    ${msg}`);
  }
}

function loadGuide() {
  const window = {};
  const sandbox = { window, console };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(GUIDE_JS, "utf8"), sandbox, { filename: "guide.js" });
  return sandbox.window.ReanGuide;
}

/** Mirror scripts/lib/rean_routes.py chapter_match_pattern + routes.js RegExp flags. */
function mockChaptersFromRoutes() {
  const data = JSON.parse(readFileSync(ROUTES_JSON, "utf8"));
  return (data.chapters || []).map((ch) => {
    const id = String(ch.id);
    let source = ch.match;
    if (!source) {
      if (/^\d+$/.test(id)) source = `^## ${id}\\. `;
      else throw new Error(`Chapter ${id} needs match in routes.json`);
    }
    return { id, match: new RegExp(source, "m") };
  });
}

function loadReader() {
  const document = {
    addEventListener() {},
    documentElement: { dataset: {} },
    body: { dataset: {} },
    querySelector() {
      return null;
    },
  };
  const location = { search: "", hash: "", pathname: "/learn.html" };
  const history = {
    state: null,
    pushState() {},
    replaceState() {},
  };
  const window = {
    document,
    location,
    history,
    addEventListener() {},
    matchMedia() {
      return { matches: false };
    },
  };
  const sandbox = { window, document, location, history, console };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(ROOT, "web/assets/js/learn.js"), "utf8"), sandbox, {
    filename: "learn.js",
  });
  return sandbox.window.ReanReader;
}

const Guide = loadGuide();
assert(Guide && typeof Guide.splitSections === "function", "ReanGuide.splitSections exported");
assert(typeof Guide.checklistIndexKey === "function", "checklistIndexKey exported");
assert(typeof Guide.normalizeChecklistSaved === "function", "normalizeChecklistSaved exported");
assert(typeof Guide.enhanceCallouts === "function", "enhanceCallouts exported");
assert(typeof Guide.matchCalloutLabel === "function", "matchCalloutLabel exported");
assert(Guide.matchCalloutLabel("Expected output:")?.kind === "expected", "Expected output maps to expected");
assert(Guide.matchCalloutLabel("Common error")?.collapsible === true, "Common error is collapsible");
assert(Guide.matchCalloutLabel("Tip")?.kind === "hint" && Guide.matchCalloutLabel("Tip")?.collapsible === false, "Tip maps to a static hint");
assert(Guide.matchCalloutLabel("Pitfall")?.kind === "pitfall", "Pitfall maps to pitfall");
assert(Guide.matchCalloutLabel("លទ្ធផលដែលរំពឹងទុក")?.kind === "expected", "Khmer Expected output maps to expected");
assert(Guide.matchCalloutLabel("កំហុសទូទៅ")?.kind === "error", "Khmer Common error maps to error");
assert(Guide.matchCalloutLabel("គន្លឹះ")?.kind === "hint", "Khmer hint maps to hint");
assert(Guide.matchCalloutLabel("ណែនាំ")?.kind === "hint", "Khmer tip maps to hint");
assert(Guide.matchCalloutLabel("អន្ទាក់")?.kind === "pitfall", "Khmer pitfall maps to pitfall");
assert(Guide.matchCalloutLabel("Note") == null, "unknown labels stay ordinary blockquotes");
assert(typeof Guide.enhanceCodeBlocks === "function", "enhanceCodeBlocks exported");

const chapters = mockChaptersFromRoutes();
assert(chapters.length >= 2, `routes.json chapters loaded (${chapters.length})`);

const sample = [
  "## How to use this guide",
  "",
  "Intro body.",
  "",
  "## Table of contents",
  "",
  "- skip",
  "",
  "## 1. What problem does Docker solve?",
  "",
  "Chapter one body with **compose**.",
  "",
  "## 2. Containerization basics",
  "",
  "Chapter two body.",
].join("\n");

const clipped = Guide.splitSections(sample, chapters, {
  clipIntroAtToc: true,
  stripLeadingHeading: true,
});
assert(clipped.length >= 2, `splitSections returns chapters (got ${clipped.length})`);
const intro = clipped.find((s) => s.id === "how-to-use");
assert(Boolean(intro), "how-to-use section present");
assert(!/Table of contents/.test(intro.body), "how-to-use clipped before TOC");
assert(!/^## /.test((intro.body.split("\n")[0] || "").trim()), "leading heading stripped for reader");

const full = Guide.splitSections(sample, chapters);
const ch1 = full.find((s) => s.id === "1");
assert(ch1 && /compose/.test(ch1.body), "search-mode body keeps chapter content");

const appendixSample = [
  "## 20. Learning path checklist",
  "",
  "- [ ] Done",
  "",
  "## Suggested weekly plan",
  "",
  "Week one.",
  "",
  "## Glossary",
  "",
  "| Term | Definition |",
  "",
  "## Next steps after this guide",
  "",
  "Keep practicing.",
].join("\n");
const appendix = Guide.splitSections(appendixSample, chapters, { stripLeadingHeading: true });
assert(appendix.some((s) => s.id === "weekly-plan"), "weekly-plan appendix section splits");
assert(appendix.some((s) => s.id === "glossary"), "glossary appendix section splits");
assert(appendix.some((s) => s.id === "next-steps"), "next-steps appendix section splits");
const ch20 = appendix.find((s) => s.id === "20");
assert(ch20 && !/Suggested weekly plan/.test(ch20.body) && !/Glossary/.test(ch20.body), "chapter 20 no longer swallows appendix");

assert(Guide.handbookChapterNumber("1") === "01", "chapter 1 keeps a two-digit handbook number");
assert(Guide.handbookChapterNumber("16") === "16", "chapter 16 is not renumbered by the sidebar");
assert(Guide.handbookChapterNumber("how-to-use") === "", "intro is not chapter 01");
assert(Guide.handbookChapterNumber("weekly-plan") === "", "weekly plan is not a numbered chapter");
assert(Guide.checklistIndexKey(0) === "i:0", "index key i:0");
assert(Guide.checklistIndexKey(3) === "i:3", "index key i:3");

const migrated = Guide.normalizeChecklistSaved(
  { "you saw hello": true, "nginx returned": false, "exec worked": true },
  3
);
assert(
  migrated["i:0"] === true && migrated["i:1"] === false && migrated["i:2"] === true,
  "legacy text keys migrate by position"
);

const indexed = Guide.normalizeChecklistSaved({ "i:0": true, "i:1": false }, 2);
assert(indexed["i:0"] === true && indexed["i:1"] === false, "index keys preserved");

const partial = Guide.normalizeChecklistSaved({ "only one legacy": true }, 3);
assert(
  partial["only one legacy"] === true && !Object.prototype.hasOwnProperty.call(partial, "i:0"),
  "mismatched legacy count kept for same-locale fallback"
);

assert(Guide.resolveChecklistChecked({ "i:1": true }, null, 1) === true, "resolve prefers index key");
assert(
  Guide.resolveChecklistChecked(
    { "nginx returned http 200 on port 8080": true },
    { textContent: "Nginx returned HTTP 200 on port 8080" },
    1
  ) === true,
  "resolve falls back to legacy text key"
);

const guideSrc = readFileSync(GUIDE_JS, "utf8");
assert(/Expected output|លទ្ធផលដែលរំពឹងទុក/.test(guideSrc), "callout labels include Expected output (EN/KM)");
assert(/Common error|កំហុសទូទៅ/.test(guideSrc), "callout labels include Common error (EN/KM)");

assert(typeof Guide.chapterSummary === "function", "chapterSummary exported");
const ch16Summary = Guide.chapterSummary(
  "### Lab: `labs/14-advanced`\n\nBuildKit cache mounts, a multi-arch inspect, Compose Watch, and an SBOM peek.\n"
);
assert(ch16Summary.includes("multi-arch") && !ch16Summary.startsWith("Lab"), "chapter summary skips the lab heading");
const sheetSummary = Guide.chapterSummary(
  "```bash\n# Images\ndocker pull IMAGE\n# cosign verify IMAGE@sha256:abc\n# Containers\ndocker ps\n```\n"
);
assert(
  sheetSummary.includes("Images") &&
    sheetSummary.includes("Containers") &&
    !sheetSummary.includes("```") &&
    !sheetSummary.includes("cosign"),
  "cheat sheet summary uses fence headings"
);
const glossSummary = Guide.chapterSummary(
  "| Term | Definition |\n|------|------------|\n| OCI | Open Container Initiative |\n| Daemon | Background engine |\n"
);
assert(glossSummary.startsWith("OCI:") && !glossSummary.includes("|"), "glossary summary uses table rows");
const leadIn = Guide.chapterSummary(
  "### Run\n\n```bash\ndocker run\n```\n\nInside the container try:\n\nWhen you exit, the container stops.\n"
);
assert(leadIn.includes("stops") && !leadIn.includes("Inside the container try"), "summary skips a short lead-in");
const listSummary = Guide.chapterSummary(
  "1. Practice labs in order under `labs/` (Lab 04 with Chapter 10; Lab 12 for deploy/CI; Lab 13 for the capstone).\n2. Re-run the Chapter 2 isolation examples until they feel obvious.\n"
);
assert(
  listSummary.includes("capstone). Re-run") && !listSummary.includes(".."),
  "list items that end in ). do not gain a second period"
);
const bareList = Guide.chapterSummary(
  "1. Install Docker Engine on the machine you will use every day for these labs\n2. Open a terminal beside this repository and keep it there\n"
);
assert(bareList.includes("labs. Open"), "bare list items gain a separator period");
const genStatic = readFileSync(join(ROOT, "scripts/generate/generate_static_pages.mjs"), "utf8");
const genSearch = readFileSync(join(ROOT, "scripts/generate/generate_search_index.py"), "utf8");
const guideRuntime = readFileSync(join(ROOT, "scripts/lib/guide_runtime.mjs"), "utf8");
assert(guideRuntime.includes("loadReanGuide") && guideRuntime.includes("splitSections"), "generators load the shared ReanGuide splitter");
assert(genStatic.includes("splitGuideForReader") && genStatic.includes("Guide.chapterSummary"), "static pages use ReanGuide split + summary");
assert(!genStatic.includes("function chapterStarts") && !genStatic.includes("function chapterSummary"), "static pages no longer reimplement the handbook splitter");
assert(genSearch.includes("split_guide.mjs"), "search index uses the shared handbook splitter");
assert(genStatic.includes("sync_en_content.sh"), "static pages generate English site copies");
assert(genSearch.includes("ensure_en_content"), "search index generates English site copies");
const gitignore = readFileSync(join(ROOT, ".gitignore"), "utf8");
assert(gitignore.includes("web/content/en/"), "generated English copies stay out of git");
assert(typeof Guide.expandSearchTerms === "function", "expandSearchTerms exported");
const composeTerms = Guide.expandSearchTerms("compose");
assert(
  composeTerms.length === 1 && composeTerms[0].includes("docker compose"),
  "compose expands to docker compose alias"
);
const phraseTerms = Guide.expandSearchTerms("docker compose volume");
assert(
  phraseTerms.some((g) => g.includes("compose")) && phraseTerms.some((g) => g.includes("volume")),
  "phrase docker compose collapses then ANDs with volume"
);
const emptyTerms = Guide.expandSearchTerms("  the and  ");
assert(emptyTerms.length === 0, "stopwords alone yield no terms");
const ciTerms = Guide.expandSearchTerms("ci");
assert(ciTerms.length === 1 && ciTerms[0].includes("github actions"), "ci expands via synonym group");

const home = readFileSync(join(ROOT, "web/index.html"), "utf8");
assert(home.includes("home.startTitle") && home.includes("start-steps"), "home has first-30-minutes onboarding");
assert(home.includes('type="application/ld+json"') && home.includes('"@type": "Course"'), "home has Course JSON-LD");
const searchJs = readFileSync(join(ROOT, "web/assets/js/search.js"), "utf8");
assert(searchJs.includes('role="combobox"'), "search input uses combobox pattern");
assert(searchJs.includes("aria-activedescendant"), "search tracks aria-activedescendant");
assert(searchJs.includes('tabindex="-1"'), "search options are not tab stops");

const i18nJs = readFileSync(join(ROOT, "web/assets/js/i18n.js"), "utf8");
assert(i18nJs.includes("stashUiForReload") && i18nJs.includes("takeUiRestore"), "locale reload UI restore helpers");
assert(i18nJs.includes("learn.notFound") && i18nJs.includes("lab.notFound"), "not-found route copy keys exist");
assert(!i18nJs.includes("02 workflow"), "labs intro does not say 02 workflow");
assert(searchJs.includes("restoreAfterLocale") || searchJs.includes("takeUiRestore"), "search restores after locale");
assert(searchJs.includes("Keep fenced commands") && searchJs.includes("\\u0000fence"), "search keeps fenced commands");
assert(!searchJs.includes('.replace(/```[\\s\\S]*?```/g, " ")'), "search does not drop code fences");
const learnJs = readFileSync(join(ROOT, "web/assets/js/learn.js"), "utf8");
assert(learnJs.includes("GUIDE_CACHE") || learnJs.includes("guide-cache"), "learn caches guide.md");
assert(learnJs.includes("isGuideCacheFresh") && learnJs.includes("no-cache"), "guide cache revalidates after deploy");
assert(learnJs.includes("revalidateGuideCache") && learnJs.includes("onUpdate"), "cached handbook paints before revalidation");
assert(learnJs.includes("refresh: true"), "a stale handbook refresh redraws the open chapter");
assert(learnJs.includes("loadLabMarkdown") && learnJs.includes("cache: true"), "labs reuse the session cache");
assert(learnJs.includes("warmNextLab"), "the next lab is fetched ahead of the click");
assert(learnJs.includes("ReanRoutes?.version"), "guide cache keys include routes version");
assert(learnJs.includes("showMissingChapter") || learnJs.includes("learn.notFound"), "learn handles unknown chapter ids");
assert(learnJs.includes('key !== "Escape"') || learnJs.includes('key === "Escape"'), "sidebar closes on Escape");
assert(learnJs.includes("prefersReducedMotion"), "learn respects reduced-motion for scroll");
assert(learnJs.includes("setupPagerKeys") && learnJs.includes("ArrowLeft"), "learn/lab support keyboard prev/next");
assert(i18nJs.includes("a11y.pagerKeys"), "pager keyboard hint string exists");
assert(learnJs.includes("normalizeLegacyHashRoute"), "legacy hash routes normalize to query params");
assert(learnJs.includes('setAttribute("aria-current", "page")'), "sidebar exposes the current chapter/lab");
assert(learnJs.includes("handbookChapterNumber"), "sidebar uses handbook chapter numbers");
assert(learnJs.includes("chapterSummary"), "learn meta description uses the chapter summary");
assert(learnJs.includes("labPlace") && learnJs.includes("lab.ofStep"), "lab reader shows path step and folder lab");
assert(learnJs.includes("learn.meta."), "non-numbered sections do not use a fake chapter number");
assert(i18nJs.includes("learn.meta.how-to-use") && i18nJs.includes("learn.meta.glossary"), "reader meta labels exist");
assert(learnJs.includes("revealActiveNav"), "sidebar scrolls the current item into view");
assert((learnJs.match(/createReader\(/g) || []).length >= 3, "learn and lab share createReader");
assert(!learnJs.includes("transitionToken"), "transition tokens live in the shared gate");

const Reader = loadReader();
assert(Reader && typeof Reader.planNavigation === "function", "planNavigation exported");
assert(typeof Reader.createTransitionGate === "function", "createTransitionGate exported");
const readerIds = ["a", "b", "c"];
const resolveReaderIndex = (id) => readerIds.indexOf(id);
const unknownNav = Reader.planNavigation({
  currentIndex: 0,
  requestedId: "missing",
  resolveIndex: resolveReaderIndex,
  push: true,
});
assert(
  unknownNav.action === "missing" && unknownNav.push === true && unknownNav.replace === false,
  "unknown id plans a history push to the missing screen"
);
const unknownQuiet = Reader.planNavigation({
  currentIndex: 0,
  requestedId: "missing",
  resolveIndex: resolveReaderIndex,
  push: false,
});
assert(unknownQuiet.action === "missing" && unknownQuiet.push === false, "unknown id without push leaves history alone");
const sameNav = Reader.planNavigation({
  currentIndex: 1,
  requestedId: "b",
  resolveIndex: resolveReaderIndex,
  push: true,
});
assert(
  sameNav.action === "same" && sameNav.push === false && sameNav.replace === true,
  "same id replaces history and does not push again"
);
const sameQuiet = Reader.planNavigation({
  currentIndex: 1,
  requestedId: "b",
  resolveIndex: resolveReaderIndex,
  push: false,
});
assert(sameQuiet.action === "same" && sameQuiet.replace === false, "same id without push leaves history alone");
const nextNav = Reader.planNavigation({
  currentIndex: -1,
  requestedId: "a",
  resolveIndex: resolveReaderIndex,
  push: false,
});
assert(nextNav.action === "show" && nextNav.hadItem === false && nextNav.index === 0, "first open has no previous item");
const gate = Reader.createTransitionGate();
const olderToken = gate.begin();
const newerToken = gate.begin();
assert(gate.isCurrent(newerToken) && !gate.isCurrent(olderToken), "a newer navigation cancels the previous token");
assert(!/location\.hash[\s\S]{0,80}return decodeURIComponent/.test(learnJs), "getRouteId no longer prefers raw hash");
assert(learnJs.includes("record(scope, 1, 1)"), "checklist-free chapters mark visited");
const notFoundHtml = readFileSync(join(ROOT, "web/404.html"), "utf8");
assert(notFoundHtml.includes("notFound.hint") && notFoundHtml.includes("notFound.ctaLab"), "404 offers recovery CTAs");
assert(notFoundHtml.includes("site-footer") && notFoundHtml.includes('lang="km"'), "404 has footer + bilingual noscript");
assert(i18nJs.includes("notFound.eyebrow") && i18nJs.includes("notFound.ctaGuide"), "404 i18n keys exist");
assert(i18nJs.includes("chapter.weekly-plan") && i18nJs.includes("chapter.glossary"), "appendix chapter titles exist");
assert(i18nJs.includes("pair.practice") && i18nJs.includes("pair.theory"), "chapter↔lab pair CTA strings exist");
const routesJs = readFileSync(join(ROOT, "web/assets/js/routes.js"), "utf8");
assert(routesJs.includes("CHAPTER_TO_LAB") && routesJs.includes("LAB_TO_CHAPTER"), "routes expose chapter↔lab maps");
assert(routesJs.includes("function labPlace"), "routes expose a path index separate from the folder id");
assert(routesJs.includes("LAB_TO_CHAPTERS"), "routes expose multi-chapter lab map");
assert(routesJs.includes("LAB_NOTES") && routesJs.includes("lab.ownBanner"), "routes expose lab note keys");
assert(learnJs.includes("renderPairCta"), "learn renders chapter↔lab pair CTA");
assert(learnJs.includes("renderLabNote") && learnJs.includes("LAB_TO_CHAPTERS"), "learn shows multi-theory + lab notes");
assert(i18nJs.includes("pair.ch16Stretch") && i18nJs.includes("lab.ownBanner"), "Ch16 stretch + capstone banner strings exist");
assert(
  i18nJs.includes("pair.afterInstall") &&
    i18nJs.includes("pair.afterImages") &&
    i18nJs.includes("pair.afterMentalModel"),
  "soft foundation practice hint strings exist"
);
assert(routesJs.includes("practiceOnly: true"), "routes mark soft pairs practiceOnly");
const siteJs = readFileSync(join(ROOT, "web/assets/js/site.js"), "utf8");
assert(siteJs.includes("beforeprint"), "print expands collapsed callouts");
assert(siteJs.includes("aria-controls") || siteJs.includes("setNavOpen"), "mobile nav manages open state");
const progressJs = readFileSync(join(ROOT, "web/assets/js/progress.js"), "utf8");
assert(progressJs.includes("handbookChapterNumber"), "home progress uses handbook chapter numbers");
assert(progressJs.includes('aria-live="polite"'), "progress transfer status is announced");
assert(progressJs.includes("importConfirm"), "progress import asks before overwrite");
assert(progressJs.includes('role="progressbar"'), "progress meters use progressbar role");
assert(progressJs.includes("progress-tip-seen") && progressJs.includes("showProgressTip"), "first checklist tick shows progress tip");
assert(i18nJs.includes("progress.tip") && i18nJs.includes("progress.tipDismiss"), "progress tip copy keys exist");
const guideJs = readFileSync(join(ROOT, "web/assets/js/guide.js"), "utf8");
assert(guideJs.includes("enhanceChecklists"), "guide exposes shared checklist wiring");
assert(guideJs.includes('source: "tick"'), "checklist change marks progress source as tick");
assert(siteJs.includes("data-checklist-scope"), "site wires static page checklists");
assert(siteJs.includes("enhanceCodeBlocks") && learnJs.includes("enhanceCodeBlocks"), "static pages and the reader share copy buttons");
assert(siteJs.includes('querySelector(".hero")'), "reveals arm immediately off the home hero");
assert(searchJs.includes("aria-modal"), "search dialog declares aria-modal");
assert(searchJs.includes("restoreOpenerFocus") || searchJs.includes("lastOpener"), "search restores focus to opener");
assert(learnJs.includes("setBackgroundInert") || learnJs.includes("inert"), "sidebar drawer inerts background");
assert(genStatic.includes("skipLabel") && genStatic.includes("a11y.skip"), "static pages bake skip-link locale");
assert(genStatic.includes("enhanceCalloutsHtml"), "static pages enhance callouts");
assert(genStatic.includes(".filter(Boolean)"), "static pager omits empty prev/next slots");
assert(genStatic.includes("pairHtml") || genStatic.includes("pair-cta"), "static pages bake pair CTA");
assert(genStatic.includes("data-checklist-scope"), "static pages expose checklist scope");
assert(genStatic.includes("static.readerHint"), "static pages bake checklist hint");

const enhanceCalloutsSrc = readFileSync(join(ROOT, "scripts/generate/enhance_callouts_html.mjs"), "utf8");
assert(enhanceCalloutsSrc.includes("matchCalloutLabel"), "static callouts use the shared label matcher");
assert(!enhanceCalloutsSrc.includes("expected\\s*output"), "static callouts no longer reimplement EN/KM label regexes");
const labCalloutSrc = readFileSync(join(ROOT, "scripts/check/check_lab_callouts.sh"), "utf8");
for (const label of [
  "Expected output",
  "Common error",
  "Hint",
  "Tip",
  "Pitfall",
  "លទ្ធផលដែលរំពឹងទុក",
  "កំហុសទូទៅ",
  "គន្លឹះ",
  "ណែនាំ",
  "អន្ទាក់",
]) {
  assert(labCalloutSrc.includes(label), `lab callout check still looks for ${label}`);
  assert(Guide.matchCalloutLabel(label), `lab callout label ${label} matches the shared matcher`);
}
const { enhanceCalloutsHtml } = await import(
  pathToFileURL(join(ROOT, "scripts/generate/enhance_callouts_html.mjs")).href
);
const sampleCallout = enhanceCalloutsHtml(
  "<blockquote><p><strong>Expected output:</strong> hello</p></blockquote>"
);
assert(sampleCallout.includes("<details") && sampleCallout.includes("md-callout-expected"), "HTML callout → details");
const tipCallout = enhanceCalloutsHtml(
  "<blockquote><p><strong>Tip:</strong> try again</p></blockquote>"
);
assert(tipCallout.includes("<aside") && tipCallout.includes("md-callout-hint"), "HTML tip → aside");
const kmCallout = enhanceCalloutsHtml(
  "<blockquote><p><strong>លទ្ធផលដែលរំពឹងទុក:</strong> ok</p></blockquote>"
);
assert(kmCallout.includes("md-callout-expected"), "Khmer Expected output label enhances");
const pitfallCallout = enhanceCalloutsHtml(
  "<blockquote><p><strong>Pitfall:</strong> careful</p></blockquote>"
);
assert(
  pitfallCallout.includes("role=\"note\"") && pitfallCallout.includes("md-callout-pitfall"),
  "HTML pitfall → aside note"
);

const homeHtml = readFileSync(join(ROOT, "web/index.html"), "utf8");
assert(homeHtml.includes("home.howPrint"), "home mentions print/PDF path");

const learnHtml = readFileSync(join(ROOT, "web/learn.html"), "utf8");
const labHtmlPage = readFileSync(join(ROOT, "web/lab.html"), "utf8");
assert(learnHtml.includes("data-print"), "learn exposes data-print control");
assert(labHtmlPage.includes("data-print"), "lab exposes data-print control");
assert(learnHtml.includes('id="main"') && labHtmlPage.includes('id="main"'), "learn/lab have #main landmark");
assert(learnHtml.includes("site-footer") && labHtmlPage.includes("site-footer"), "learn/lab SPA pages include footer");
assert(learnHtml.includes('lang="km"') && labHtmlPage.includes('lang="km"'), "noscript fallback is bilingual");
assert(siteJs.includes("md-callout"), "print path targets md-callout details");
const labsHtml = readFileSync(join(ROOT, "web/labs.html"), "utf8");
assert(labsHtml.includes("reveal-block") && labsHtml.includes("data-lab-duration"), "labs index uses reveal-block + baked durations");

const staticLabSample = readFileSync(join(ROOT, "web/lab/03-dockerfile.html"), "utf8");
assert(
  staticLabSample.includes("md-callout-expected") || staticLabSample.includes("md-callout"),
  "static lab pages bake enhanced callouts"
);
assert(staticLabSample.includes("pair-cta") || staticLabSample.includes("pair.practice"), "static lab has pair CTA");
assert(staticLabSample.includes("data-checklist-scope"), "static lab exposes checklist scope");
assert(staticLabSample.includes("progress.js"), "static lab loads progress.js");
const bootJs = readFileSync(join(ROOT, "web/assets/js/boot.js"), "utf8");
assert(bootJs.includes("serviceWorker") && bootJs.includes("sw.js"), "boot.js registers the offline service worker");
const swJs = readFileSync(join(ROOT, "web/sw.js"), "utf8");
assert(swJs.includes("offline-precache.json") && swJs.includes("caches.open"), "service worker reads the offline precache");

if (fail) {
  console.error("Frontend logic checks failed.");
  process.exit(1);
}
console.log("Frontend logic checks passed.");
