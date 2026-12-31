export type PlatformModuleId = "arabic" | "names" | "finance";

export type PlatformModule = {
  id: PlatformModuleId;
  titleKey: "arabicCourse" | "namesCourse" | "financeCourse";
  descriptionKey: "arabicCourseDescription" | "namesCourseDescription" | "financeCourseDescription";
  actionLabelKey: "startArabic" | "startNames" | "startFinance";
  route: "/arabic/" | "/names/" | "/finance/";
  symbol: string;
  status: "available";
};

/**
 * The portal only exposes modules that are already usable.
 * Planned features must not appear here until they have a working,
 * reviewed implementation and a clear owner for their data.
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
    id: "finance",
    titleKey: "financeCourse",
    descriptionKey: "financeCourseDescription",
    actionLabelKey: "startFinance",
    route: "/finance/",
    symbol: "◔",
    status: "available",
  },
] as const;
