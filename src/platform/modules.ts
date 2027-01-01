export type PlatformModuleId = "arabic" | "names" | "prayer-times" | "qada";

export type PlatformModule = {
  id: PlatformModuleId;
  titleKey: "arabicCourse" | "namesCourse" | "prayerTimesCourse" | "qadaPlannerCourse";
  descriptionKey: "arabicCourseDescription" | "namesCourseDescription" | "prayerTimesCourseDescription" | "qadaPlannerCourseDescription";
  actionLabelKey: "startArabic" | "startNames" | "startPrayerTimes" | "startQadaPlanner";
  route: "/arabic/" | "/names/" | "/prayer-times/" | "/qada-prayers/";
  symbol: string;
  status: "available";
};

/**
 * The portal only exposes modules that have a working, independently routed
 * implementation. Planned features must not appear here before release review.
 */
export const platformModules: readonly PlatformModule[] = [
  {
    id: "arabic",
    titleKey: "arabicCourse",
    descriptionKey: "arabicCourseDescription",
    actionLabelKey: "startArabic",
    route: "/arabic/",
    symbol: "ا",
    status: "available",
  },
  {
    id: "names",
    titleKey: "namesCourse",
    descriptionKey: "namesCourseDescription",
    actionLabelKey: "startNames",
    route: "/names/",
    symbol: "ﷲ",
    status: "available",
  },
  {
    id: "prayer-times",
    titleKey: "prayerTimesCourse",
    descriptionKey: "prayerTimesCourseDescription",
    actionLabelKey: "startPrayerTimes",
    route: "/prayer-times/",
    symbol: "◷",
    status: "available",
  },
  {
    id: "qada",
    titleKey: "qadaPlannerCourse",
    descriptionKey: "qadaPlannerCourseDescription",
    actionLabelKey: "startQadaPlanner",
    route: "/qada-prayers/",
    symbol: "✓",
    status: "available",
  },
] as const;
