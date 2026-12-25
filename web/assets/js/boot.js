(() => {
  // Must load synchronously in <head> (no defer/async) so theme/locale apply
  // before first paint, and <rean-header> is defined before the parser hits it.
  try {
    if ("serviceWorker" in navigator) {
      const swUrl = new URL("sw.js", document.baseURI);
      window.addEventListener("load", () => {
        navigator.serviceWorker.register(swUrl).catch(() => {});
      });
    }
  } catch (_) {
    /* private mode or unsupported */
  }

  try {
    const storedTheme = localStorage.getItem("rean-theme");
    const theme =
      storedTheme === "light" || storedTheme === "dark"
        ? storedTheme
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    document.documentElement.dataset.theme = theme;
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    const metaColor = document.querySelector('meta[name="theme-color"]');
    if (metaScheme) metaScheme.content = theme;
    if (metaColor) metaColor.content = theme === "dark" ? "#0b1622" : "#f2f6fa";
  } catch (_) {
    document.documentElement.dataset.theme = "light";
  }

  try {
    const params = new URLSearchParams(location.search);
    const urlLang = params.get("lang");
    let locale = urlLang === "km" || urlLang === "en" ? urlLang : null;
    if (!locale) {
      const storedLocale = localStorage.getItem("rean-locale");
      locale = storedLocale === "km" || storedLocale === "en" ? storedLocale : null;
    }
    if (!locale) {
      const langs = Array.isArray(navigator.languages) ? navigator.languages : [navigator.language];
      locale = langs.some((l) => String(l || "").toLowerCase().startsWith("km")) ? "km" : "en";
    }
    if (urlLang === "km" || urlLang === "en") {
      try {
        localStorage.setItem("rean-locale", urlLang);
      } catch (_) {
        /* private mode */
      }
    }
    document.documentElement.lang = locale === "km" ? "km" : "en";
    document.documentElement.dataset.locale = locale;

    // Preload the critical face for the active locale (avoids late font swap on brand/UI).
    const fontHref =
      locale === "km"
        ? "./assets/fonts/kantumruy-pro/khmer-700.woff2"
        : "./assets/fonts/space-grotesk/latin-700.woff2";
    if (!document.head.querySelector(`link[rel="preload"][href="${fontHref}"]`)) {
      const preload = document.createElement("link");
      preload.rel = "preload";
      preload.as = "font";
      preload.type = "font/woff2";
      preload.href = fontHref;
      preload.crossOrigin = "anonymous";
      document.head.appendChild(preload);
    }
  } catch (_) {
    document.documentElement.lang = "en";
    document.documentElement.dataset.locale = "en";
  }

  if (typeof customElements === "undefined" || customElements.get("rean-header")) return;

  customElements.define(
    "rean-header",
    class extends HTMLElement {
      connectedCallback() {
        if (this.dataset.mounted) return;
        this.dataset.mounted = "true";
        this.innerHTML = `
      <div class="wrap">
        <a class="logo" href="./index.html">rean<span>-docker</span></a>
        <nav class="nav" id="site-nav" data-nav>
          <a href="./index.html" data-i18n="nav.home">Home</a>
          <a href="./learn.html" data-i18n="nav.learn">Learn</a>
          <a href="./labs.html" data-i18n="nav.labs">Labs</a>
          <a href="./learn.html?c=19" data-i18n="nav.cheatsheet">Cheat sheet</a>
        </nav>
        <div class="header-actions">
          <div class="lang-switch" role="group" data-i18n-attr="aria-label:lang.group">
            <button type="button" data-set-lang="en" aria-pressed="false">EN</button>
            <button type="button" data-set-lang="km" aria-pressed="false">ខ្មែរ</button>
          </div>
          <button class="search-toggle" type="button" data-search-open aria-label="Search" title="Search">
            <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
              <circle cx="10.5" cy="10.5" r="6.25" fill="none" stroke="currentColor" stroke-width="1.85" />
              <path d="M15.2 15.2 20 20" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" />
            </svg>
          </button>
          <button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch to dark theme" aria-pressed="false">
            <svg class="theme-icon" viewBox="0 0 24 24" aria-hidden="true">
              <mask id="theme-icon-mask" class="theme-icon-mask">
                <rect width="24" height="24" fill="#fff" />
                <circle class="theme-icon-hole" cx="12" cy="12" r="8" fill="#000" />
              </mask>
              <circle class="theme-icon-core" cx="12" cy="12" r="5" mask="url(#theme-icon-mask)" />
              <g class="theme-icon-rays">
                <line x1="12" y1="1.5" x2="12" y2="3.5" />
                <line x1="12" y1="20.5" x2="12" y2="22.5" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1.5" y1="12" x2="3.5" y2="12" />
                <line x1="20.5" y1="12" x2="22.5" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </g>
            </svg>
          </button>
          <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-nav" data-i18n-attr="aria-label:nav.menu" aria-label="Menu">
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>`;
      }
    }
  );
})();
