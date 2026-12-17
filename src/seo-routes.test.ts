import { describe, expect, it } from "vitest";
import routeData from "../seo/routes.json";

type SeoRoute = {
  path: string;
  kind: string;
  title: string;
  description: string;
  h1: string;
};

const routes = routeData as SeoRoute[];
const lessonRoutes = routes.filter((route) => route.kind === "lesson");

describe("ALIFLY SEO route catalogue", () => {
  it("contains unique, well-formed route paths", () => {
    const paths = routes.map((route) => route.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.every((path) => path.startsWith("/") && (path === "/" || path.endsWith("/")))).toBe(true);
  });

  it("covers all twenty-seven lessons currently in the course", () => {
    expect(lessonRoutes).toHaveLength(27);
    expect(lessonRoutes.filter((route) => route.path.startsWith("/study/alphabet-"))).toHaveLength(9);
    expect(lessonRoutes.filter((route) => route.path.startsWith("/study/vowels-"))).toHaveLength(3);
    expect(lessonRoutes.filter((route) => route.path.startsWith("/study/reading-foundations-"))).toHaveLength(5);
    expect(lessonRoutes.filter((route) => route.path.startsWith("/study/vocabulary-"))).toHaveLength(3);
    expect(lessonRoutes.filter((route) => route.path.startsWith("/study/sentence-reading-"))).toHaveLength(2);
    expect(lessonRoutes.filter((route) => route.path.startsWith("/study/conversation-"))).toHaveLength(5);
  });

  it("includes the final vocabulary and dialogue lessons", () => {
    expect(lessonRoutes.map((route) => route.path)).toEqual(expect.arrayContaining([
      "/study/vocabulary-01/",
      "/study/vocabulary-02/",
      "/study/vocabulary-03/",
      "/study/conversation-05/",
      "/study/reading-foundations-01/",
      "/study/reading-foundations-05/",
      "/study/sentence-reading-01/",
      "/study/sentence-reading-02/",
    ]));
  });

  it("does not advertise audio that is no longer part of the product", () => {
    const home = routes.find((route) => route.path === "/");
    expect(home).toBeDefined();
    expect(home?.description).not.toMatch(/аудио|озвучк/iu);
  });
});
