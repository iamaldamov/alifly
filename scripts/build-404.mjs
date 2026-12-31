import { access, copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const outputDir = resolve("dist");
const indexFile = resolve(outputDir, "index.html");
const fallbackFile = resolve(outputDir, "404.html");

await access(indexFile);
const indexHtml = await readFile(indexFile, "utf8");
await copyFile(indexFile, fallbackFile);

const routePages = [
  {
    path: "login",
    title: "Вход в аккаунт ALIFLY | Сохранение прогресса",
    description: "Войди в аккаунт ALIFLY, чтобы синхронизировать прогресс и продолжать обучение на разных устройствах.",
    canonical: "https://iamaldamov.github.io/alifly/login",
    robots: "noindex, nofollow",
  },
  {
    path: "finance",
    title: "Личные финансы — ALIFLY",
    description: "Личный учёт доходов и расходов в браузере. Финансовые записи не индексируются поисковыми системами.",
    canonical: "https://iamaldamov.github.io/alifly/finance/",
    robots: "noindex, nofollow",
  },
];

function escapeAttribute(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
}

function replaceTag(html, pattern, replacement) {
  if (!pattern.test(html)) {
    throw new Error("Could not find expected HTML metadata pattern: " + pattern);
  }
  return html.replace(pattern, replacement);
}

for (const route of routePages) {
  const title = escapeAttribute(route.title);
  const description = escapeAttribute(route.description);
  const canonical = escapeAttribute(route.canonical);
  const robots = route.robots ?? "index, follow, max-image-preview:large";

  let html = indexHtml;
  html = replaceTag(html, /<title>[\s\S]*?<\/title>/, "<title>" + title + "</title>");
  html = replaceTag(html, /<meta\s+name="description"[\s\S]*?\/>/, '<meta name="description" content="' + description + '" />');
  html = replaceTag(html, /<meta\s+name="robots"[^>]*\/>/, '<meta name="robots" content="' + robots + '" />');
  html = replaceTag(html, /<link\s+rel="canonical"[^>]*\/>/, '<link rel="canonical" href="' + canonical + '" />');
  html = replaceTag(html, /<link\s+rel="alternate"\s+hreflang="ru"[^>]*\/>/, '<link rel="alternate" hreflang="ru" href="' + canonical + '" />');
  html = replaceTag(html, /<link\s+rel="alternate"\s+hreflang="x-default"[^>]*\/>/, '<link rel="alternate" hreflang="x-default" href="' + canonical + '" />');
  html = replaceTag(html, /<meta\s+property="og:title"[^>]*\/>/, '<meta property="og:title" content="' + title + '" />');
  html = replaceTag(html, /<meta\s+property="og:description"[\s\S]*?\/>/, '<meta property="og:description" content="' + description + '" />');
  html = replaceTag(html, /<meta\s+property="og:url"[^>]*\/>/, '<meta property="og:url" content="' + canonical + '" />');
  html = replaceTag(html, /<meta\s+name="twitter:title"[^>]*\/>/, '<meta name="twitter:title" content="' + title + '" />');
  html = replaceTag(html, /<meta\s+name="twitter:description"[\s\S]*?\/>/, '<meta name="twitter:description" content="' + description + '" />');

  const destination = resolve(outputDir, route.path, "index.html");
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, html, "utf8");
}

const SITE_BASE = "https://iamaldamov.github.io/alifly";
const seoRoutes = JSON.parse(await readFile(resolve("seo/routes.json"), "utf8"));
if (!Array.isArray(seoRoutes) || seoRoutes.length === 0) {
  throw new Error("ALIFLY: SEO route catalogue is missing or empty.");
}

// Validate the JSON-LD before publishing the build output.
const jsonLdMarker = '<script type="application/ld+json">';
const jsonLdStart = indexHtml.indexOf(jsonLdMarker);
const jsonLdEnd = indexHtml.indexOf("</script>", jsonLdStart + jsonLdMarker.length);
if (jsonLdStart < 0 || jsonLdEnd < 0) {
  throw new Error("ALIFLY: no complete JSON-LD block was found in index.html.");
}
const jsonLd = indexHtml.slice(jsonLdStart + jsonLdMarker.length, jsonLdEnd).trim();
try {
  JSON.parse(jsonLd);
} catch (error) {
  throw new Error("ALIFLY: JSON-LD in index.html is invalid.", { cause: error });
}

// The Vite SEO plugin owns sitemap.xml. Never overwrite it in postbuild.
const sitemapFile = resolve(outputDir, "sitemap.xml");
await access(sitemapFile);
const sitemapXml = await readFile(sitemapFile, "utf8");
if (!sitemapXml.includes("<urlset") || !sitemapXml.includes("</urlset>")) {
  throw new Error("ALIFLY: generated sitemap.xml is not a valid urlset document.");
}
const sitemapLocations = sitemapXml
  .split("<loc>")
  .slice(1)
  .map((part) => {
    const closingTag = part.indexOf("</loc>");
    if (closingTag < 0) throw new Error("ALIFLY: sitemap contains an unclosed loc element.");
    return part.slice(0, closingTag).trim();
  });
const expectedLocations = seoRoutes.map((route) => SITE_BASE + route.path);
const uniqueLocations = new Set(sitemapLocations);
const missingLocations = expectedLocations.filter((url) => !uniqueLocations.has(url));
const unexpectedLocations = sitemapLocations.filter((url) => !expectedLocations.includes(url));
if (
  sitemapLocations.length !== expectedLocations.length ||
  uniqueLocations.size !== sitemapLocations.length ||
  missingLocations.length > 0 ||
  unexpectedLocations.length > 0
) {
  throw new Error(
    "ALIFLY: sitemap does not match seo/routes.json. " +
    "Expected " + expectedLocations.length + " unique URLs; found " + sitemapLocations.length +
    ". Missing: " + missingLocations.join(", ") +
    ". Unexpected: " + unexpectedLocations.join(", "),
  );
}

// Every non-home SEO route must have an emitted static HTML entry point.
for (const route of seoRoutes) {
  if (route.path === "/") continue;
  const relativePath = route.path.slice(1, -1);
  await access(resolve(outputDir, relativePath, "index.html"));
}

// Prevent this fallback script from replacing a page emitted by the SEO plugin.
const seoPaths = new Set(seoRoutes.map((route) => route.path));
for (const route of routePages) {
  const routePath = "/" + route.path + "/";
  if (seoPaths.has(routePath)) {
    throw new Error("ALIFLY: postbuild fallback would overwrite a static SEO page: " + routePath);
  }
  const routeFile = resolve(outputDir, route.path, "index.html");
  // Read once instead of checking access and then reading: the second operation
  // would create a time-of-check/time-of-use race and is unnecessary.
  const routeHtml = await readFile(routeFile, "utf8");
  if (route.robots === "noindex, nofollow" && !/<meta name="robots" content="noindex, nofollow"\s*\/>/.test(routeHtml)) {
    throw new Error("ALIFLY: private route must carry a noindex robots directive: " + routePath);
  }
}

console.log(
  "ALIFLY: generated 404.html and SPA fallback pages; validated " +
  seoRoutes.length + " SEO routes, sitemap.xml and JSON-LD.",
);
