import { CalculationMethod } from "adhan";
import type { CalculationParameters } from "adhan";
import type { PrayerCalculationMethodId } from "./types";

type MethodFactory = () => CalculationParameters;

/**
 * These are calculation presets offered by Adhan JS.
 * They are selectable algorithms, not claims that a method is the official
 * timetable authority for a particular country or mosque.
 */
export const PRAYER_METHOD_FACTORIES: Record<PrayerCalculationMethodId, MethodFactory> = {
  "muslim-world-league": () => CalculationMethod.MuslimWorldLeague(),
  egyptian: () => CalculationMethod.Egyptian(),
  karachi: () => CalculationMethod.Karachi(),
  "umm-al-qura": () => CalculationMethod.UmmAlQura(),
  dubai: () => CalculationMethod.Dubai(),
  "moonsighting-committee": () => CalculationMethod.MoonsightingCommittee(),
  "north-america": () => CalculationMethod.NorthAmerica(),
  kuwait: () => CalculationMethod.Kuwait(),
  qatar: () => CalculationMethod.Qatar(),
  singapore: () => CalculationMethod.Singapore(),
  tehran: () => CalculationMethod.Tehran(),
  turkey: () => CalculationMethod.Turkey(),
};
