import routeData from "../seo/routes.json";
import "./seo-navigation.css";

type SeoRoute = {
  path: string;
  title: string;
  description: string;
  h1: string;
  summary: string;
  kind: "home" | "hub" | "letter" | "lesson";
};

type Variant = "arabic" | "lessons" | "names" | "alif";
type Breadcrumb = { name: string; path: string };

const routes = routeData as SeoRoute[];
const siteUrl = "https://iamaldamov.github.io/alifly";

function buildBreadcrumbs(variant: Variant): Breadcrumb[] {
  const currentPath = variant === "arabic" ? "/arabic/" :
    variant === "lessons" ? "/lessons/" :
    variant === "names" ? "/names/" : "/lessons/alif/";
  const current = routes.find((route) => route.path === currentPath);
  const items: Breadcrumb[] = [{ name: "Главная", path: "/" }];

  if (variant === "arabic") items.push({ name: "Арабский язык", path: currentPath });
  if (variant === "lessons") items.push({ name: "Уроки арабского языка", path: currentPath });
  if (variant === "names") items.push({ name: "99 имён Аллаха", path: currentPath });
  if (variant === "alif") {
    items.push({ name: "Уроки арабского языка", path: "/lessons/" });
    items.push({ name: current?.h1 ?? "Арабская буква Алиф", path: currentPath });
  }
  return items;
}

function LessonLinks({ kind }: { kind: "letter" | "lesson" }) {
  return (
    <ul className="seo-resource-list">
      {routes.filter((route) => route.kind === kind).map((route) => (
        <li key={route.path}><a href={"/alifly" + route.path}>{route.h1}</a></li>
      ))}
    </ul>
  );
}

export default function SeoResourceNavigation({ variant }: { variant: Variant }) {
  const breadcrumbs = buildBreadcrumbs(variant);
  const currentPath = variant === "arabic" ? "/arabic/" :
    variant === "lessons" ? "/lessons/" :
    variant === "names" ? "/names/" : "/lessons/alif/";
  const current = routes.find((route) => route.path === currentPath);
  const siblings = variant === "alif" ? routes.filter((route) => route.kind === "letter") :
    variant === "lessons" ? routes.filter((route) => route.kind === "lesson") : [];
  const siblingIndex = siblings.findIndex((route) => route.path === currentPath);
  const next = siblingIndex >= 0 ? siblings[siblingIndex + 1] : undefined;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: siteUrl + item.path,
    })),
  };

  return (
    <section className="seo-resource-navigation" aria-label="Связанные учебные материалы">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <nav className="seo-resource-breadcrumbs" aria-label="Хлебные крошки">
        <ol>
          {breadcrumbs.map((item, index) => (
            <li key={item.path} aria-current={index === breadcrumbs.length - 1 ? "page" : undefined}>
              {index === breadcrumbs.length - 1
                ? <span>{item.name}</span>
                : <a href={"/alifly" + item.path}>{item.name}</a>}
            </li>
          ))}
        </ol>
      </nav>

      {variant === "arabic" && (
        <details className="seo-resource-directory">
          <summary>Все 28 букв арабского алфавита</summary>
          <h2>Буквы арабского алфавита</h2>
          <section data-seo-group="letters"><LessonLinks kind="letter" /></section>
          <p>После знакомства с буквами переходи к <a href="/alifly/lessons/">последовательным урокам чтения</a>.</p>
        </details>
      )}

      {variant === "lessons" && (
        <details className="seo-resource-directory">
          <summary>Все 27 последовательных уроков</summary>
          <h2>Уроки арабского языка</h2>
          <section data-seo-group="lessons"><LessonLinks kind="lesson" /></section>
          <p>Нужно повторить алфавит? Открой <a href="/alifly/arabic/">раздел букв арабского языка</a>.</p>
        </details>
      )}

      {variant === "names" && (
        <div className="seo-course-fallback">
          <h2>Открыть курс 99 имён Аллаха</h2>
          <p>{current?.summary}</p>
          <p><a href="https://iamaldamov.github.io/99-names-of-allah/">Открыть самостоятельное приложение 99 имён Аллаха</a></p>
        </div>
      )}

      {variant === "alif" && (
        <nav className="seo-resource-related" aria-label="Навигация по материалам">
          <span />
          <a href="/alifly/arabic/">Все буквы</a>
          {next && <a rel="next" href={"/alifly" + next.path}>{next.h1} →</a>}
        </nav>
      )}
    </section>
  );
}
