import type { Plugin } from "vite";

export type SeoRoute = {
  path: string;
  title: string;
  description: string;
  h1: string;
  summary: string;
  kind: "home" | "hub" | "letter" | "lesson";
  arabic?: string;
  subject?: string;
};

const SITE_URL = "https://iamaldamov.github.io/alifly";
const NAMES_APP_URL = "https://iamaldamov.github.io/99-names-of-allah/";

const escapeHtml = (value: string) => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

function sitePath(path: string): string {
  return "/alifly" + path;
}

type BreadcrumbItem = { name: string; path: string };

function getBreadcrumbItems(route: SeoRoute): BreadcrumbItem[] {
  const items: BreadcrumbItem[] = [{ name: "Главная", path: "/" }];

  if (route.path === "/arabic/") {
    items.push({ name: "Арабский язык", path: route.path });
    return items;
  }
  if (route.path === "/names/") {
    items.push({ name: "99 имён Аллаха", path: route.path });
    return items;
  }
  if (route.path === "/lessons/") {
    items.push({ name: "Уроки арабского языка", path: route.path });
    return items;
  }
  if (route.kind === "letter" || route.kind === "lesson") {
    items.push({ name: "Уроки арабского языка", path: "/lessons/" });
    items.push({ name: route.h1, path: route.path });
    return items;
  }

  items.push({ name: route.h1, path: route.path });
  return items;
}

function renderBreadcrumbs(items: BreadcrumbItem[]): string {
  const list = items.map((item, index) => {
    const current = index === items.length - 1;
    return current
      ? '<li aria-current="page">' + escapeHtml(item.name) + "</li>"
      : '<li><a href="' + sitePath(item.path) + '">' + escapeHtml(item.name) + "</a></li>";
  }).join("");
  return '<nav class="seo-breadcrumbs" aria-label="Хлебные крошки"><ol>' + list + "</ol></nav>";
}

function renderBreadcrumbJsonLd(items: BreadcrumbItem[]): string {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: SITE_URL + item.path,
    })),
  };
  return '<script type="application/ld+json">' + JSON.stringify(data).replaceAll("<", "\\u003c") + "</script>";
}

function renderLinkList(routes: SeoRoute[], group: "letter" | "lesson"): string {
  return routes
    .filter((route) => route.kind === group)
    .map((route) => '<li><a href="' + sitePath(route.path) + '">' + escapeHtml(route.h1) + "</a></li>")
    .join("");
}

function renderRouteDirectory(route: SeoRoute, routes: SeoRoute[]): string {
  if (route.path === "/arabic/") {
    return '<details class="seo-route-directory">' +
      "<summary>Все 28 букв арабского алфавита</summary>" +
      '<section data-seo-group="letters"><h2>Буквы арабского алфавита</h2><ul>' +
      renderLinkList(routes, "letter") +
      "</ul></section>" +
      '<p>После знакомства с буквами переходи к <a href="' + sitePath("/lessons/") +
      '">последовательным урокам чтения</a>.</p></details>';
  }

  if (route.path === "/lessons/") {
    return '<details class="seo-route-directory">' +
      "<summary>Все 27 последовательных уроков</summary>" +
      '<section data-seo-group="lessons"><h2>Уроки арабского языка</h2><ul>' +
      renderLinkList(routes, "lesson") +
      "</ul></section>" +
      '<p>Нужно повторить алфавит? Открой <a href="' + sitePath("/arabic/") +
      '">раздел букв арабского языка</a>.</p></details>';
  }

  if (route.path === "/names/") {
    return '<section class="seo-course-fallback" aria-labelledby="seo-course-fallback-title">' +
      '<h2 id="seo-course-fallback-title">Открыть курс 99 имён Аллаха</h2>' +
      "<p>" + escapeHtml(route.summary) + "</p>" +
      '<p><a href="' + NAMES_APP_URL + '">Открыть самостоятельное приложение 99 имён Аллаха</a></p>' +
      "</section>";
  }

  return "";
}

function renderRelatedNavigation(route: SeoRoute, routes: SeoRoute[]): string {
  if (route.kind !== "letter" && route.kind !== "lesson") return "";

  const siblings = routes.filter((item) => item.kind === route.kind);
  const index = siblings.findIndex((item) => item.path === route.path);
  if (index < 0) return "";

  const previous = siblings[index - 1];
  const next = siblings[index + 1];
  const overviewPath = route.kind === "letter" ? "/arabic/" : "/lessons/";
  const overviewLabel = route.kind === "letter" ? "Все буквы" : "Все уроки";
  const previousLink = previous
    ? '<a rel="prev" href="' + sitePath(previous.path) + '">← ' + escapeHtml(previous.h1) + "</a>"
    : "<span></span>";
  const nextLink = next
    ? '<a rel="next" href="' + sitePath(next.path) + '">' + escapeHtml(next.h1) + " →</a>"
    : "<span></span>";

  return '<nav class="seo-related-navigation" aria-label="Навигация по материалам">' +
    previousLink +
    '<a href="' + sitePath(overviewPath) + '">' + overviewLabel + "</a>" +
    nextLink +
    "</nav>";
}

const staticPageStyles = '<style>' +
  '.seo-static-main,.seo-static-route-footer{box-sizing:border-box;width:min(100% - 36px,780px);margin:0 auto;padding:28px 0 42px;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#20372e;line-height:1.65}' +
  '.seo-static-main h1{margin:18px 0 12px;font-size:clamp(28px,5vw,40px);line-height:1.15;letter-spacing:-.03em}' +
  '.seo-static-main p{font-size:16px}' +
  '.seo-static-main .arabic{font-family:serif;font-size:clamp(42px,8vw,72px);line-height:1.5;text-align:center;padding:20px}' +
  '.seo-breadcrumbs{font-size:13px;color:#66746b}' +
  '.seo-breadcrumbs ol{display:flex;flex-wrap:wrap;align-items:center;gap:8px;list-style:none;padding:0;margin:0}' +
  '.seo-breadcrumbs li+li:before{content:"/";margin-right:8px;color:#9aa59d}' +
  '.seo-breadcrumbs a,.seo-static-main a,.seo-static-route-footer a{color:#285b45;text-underline-offset:3px}' +
  '.seo-route-directory,.seo-course-fallback{box-sizing:border-box;margin:24px 0;padding:16px 18px;border:1px solid #e1e9e1;border-radius:16px;background:#fff}' +
  '.seo-route-directory summary{font-weight:700;cursor:pointer}' +
  '.seo-route-directory h2,.seo-course-fallback h2{margin:14px 0 8px;font-size:17px}' +
  '.seo-route-directory ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:7px 18px;list-style:none;padding:0;margin:12px 0}' +
  '.seo-route-directory li{font-size:13px}' +
  '.seo-route-directory p,.seo-course-fallback p{font-size:14px}' +
  '.seo-related-navigation{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:14px;margin-top:28px;padding-top:18px;border-top:1px solid #e1e9e1;font-size:13px}' +
  '.seo-related-navigation a:last-child{text-align:right}' +
  '.seo-related-navigation span{min-width:0}' +
  '@media(max-width:540px){.seo-related-navigation{grid-template-columns:1fr;gap:8px}.seo-related-navigation a:last-child{text-align:left}}' +
  "</style>";

export function staticSeoPages(routes: SeoRoute[]): Plugin {
  return {
    name: "alifly-static-seo-pages",
    apply: "build",
    generateBundle(_options, bundle) {
      const entryChunk = Object.values(bundle).find((item) => item.type === "chunk" && item.isEntry);
      const entryCssFiles = entryChunk.viteMetadata?.importedCss ?? new Set<string>();
      const cssLinks = [...entryCssFiles]
        .filter((fileName) => {
          const asset = bundle[fileName];
          return asset?.type === "asset" && fileName.endsWith(".css");
        })
        .map((fileName) => '<link rel="stylesheet" crossorigin href="/alifly/' + fileName + '">')
        .join("\n");

      if (!entryChunk) throw new Error("ALIFLY: Vite entry bundle was not found for static SEO routes.");

      const uniquePaths = new Set(routes.map((route) => route.path));
      if (uniquePaths.size !== routes.length) throw new Error("ALIFLY: SEO route catalogue contains duplicate paths.");

      const sitemapUrls = routes.map((route) => {
        return "  <url><loc>" + escapeHtml(SITE_URL + route.path) + "</loc></url>";
      }).join("\n");

      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          sitemapUrls + "\n</urlset>",
      });

      for (const route of routes) {
        if (route.path === "/") continue;

        const path = route.path.split("/").filter(Boolean).join("/");
        const fileName = path ? path + "/index.html" : "index.html";
        const canonical = SITE_URL + route.path;
        const title = escapeHtml(route.title);
        const description = escapeHtml(route.description);
        const heading = escapeHtml(route.h1);
        const summary = escapeHtml(route.summary);
        const arabic = route.arabic ? '<p class="arabic" lang="ar" dir="rtl">' + escapeHtml(route.arabic) + "</p>" : "";
        const interactive = route.kind === "hub" || route.path === "/lessons/alif/";
        const breadcrumbHtml = renderBreadcrumbs(getBreadcrumbItems(route));
        const breadcrumbJsonLd = renderBreadcrumbJsonLd(getBreadcrumbItems(route));
        const directory = renderRouteDirectory(route, routes);
        const relatedNavigation = renderRelatedNavigation(route, routes);
        const appAssets = interactive ? cssLinks + "\n" : "";

        const staticFallback = '<main class="seo-static-main">' + breadcrumbHtml +
          "<h1>" + heading + "</h1>" + arabic + "<p>" + summary + "</p>" +
          directory + relatedNavigation + '<p><a href="/alifly/">Вернуться на главную ALIFLY</a></p></main>';
        const appMount = interactive
          ? '<div id="root"></div><noscript>' + staticFallback +
            '</noscript><script type="module" crossorigin src="/alifly/' + entryChunk.fileName + '"></script>'
          : staticFallback;

        const html = '<!doctype html>\n<html lang="ru">\n<head>\n' +
          '<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n' +
          '<meta name="theme-color" content="#FFFFFF"><meta name="color-scheme" content="light">\n<link rel="icon" href="/alifly/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/alifly/apple-touch-icon.png">\n' +
          '<script>(function(){document.documentElement.setAttribute("data-theme","light");document.documentElement.style.colorScheme="light";})();</script>\n' +
          "<title>" + title + "</title><meta name=\"description\" content=\"" + description + "\"><meta name=\"robots\" content=\"index,follow\">\n" +
          '<link rel="canonical" href="' + canonical + '">\n' +
          '<link rel="alternate" hreflang="ru" href="' + canonical + '"><link rel="alternate" hreflang="x-default" href="' + canonical + '">\n' +
          '<meta property="og:type" content="website"><meta property="og:site_name" content="ALIFLY"><meta property="og:locale" content="ru_RU">' +
          '<meta property="og:title" content="' + title + '"><meta property="og:description" content="' + description + '"><meta property="og:url" content="' + canonical + '">\n' +
          '<meta name="twitter:card" content="summary"><meta name="twitter:title" content="' + title + '"><meta name="twitter:description" content="' + description + '">\n' +
          breadcrumbJsonLd + "\n" + staticPageStyles + "\n" + appAssets +
          '</head>\n<body>' + appMount + '</body>\n</html>';

        this.emitFile({ type: "asset", fileName, source: html });
      }
    },
  };
}
