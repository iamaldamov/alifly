export type PlatformModuleId = "arabic" | "names";

export type PlatformModule = {
  id: PlatformModuleId;
  titleKey: "arabicCourse" | "namesCourse";
  descriptionKey: "arabicCourseDescription" | "namesCourseDescription";
  actionLabelKey: "startArabic" | "startNames";
  route: "/arabic/" | "/names/";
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
] as const;
