export type SourceRights = {
  /** Explicit permission to display the material in the ALIFLY reader. */
  displayAllowed: boolean;
  /** Explicit permission to redistribute source files; false is valid for streaming-only sources. */
  redistributionAllowed: boolean;
  licenseName: string;
  termsUrl: string;
  verifiedAt: string | null;
};

export type QuranEditionManifest = {
  id: string;
  editionName: string;
  sourceName: string;
  sourceUrl: string;
  sourceRevision: string;
  sha256: string;
  rights: SourceRights;
  editorialReview: {
    status: "not-reviewed" | "in-review" | "verified";
    reviewerName: string | null;
    reviewedAt: string | null;
    referenceDescription: string | null;
  };
};

export type SurahMetadata = {
  number: number;
  nameArabic: string;
  expectedAyahCount: number;
};

export type QuranAyahRecord = {
  surahNumber: number;
  ayahNumber: number;
  /** Display text is preserved verbatim; validators must never normalize it. */
  text: string;
};

export type TranslationEdition = {
  id: string;
  language: string;
  translator: string;
  editionName: string;
  sourceUrl: string;
  rights: SourceRights;
  reviewStatus: "not-reviewed" | "in-review" | "verified";
};

export type TranslationAyahRecord = {
  translationEditionId: string;
  surahNumber: number;
  ayahNumber: number;
  text: string;
};

export type QuranAudioSource = {
  id: string;
  reciter: string;
  sourceUrl: string;
  streamingAllowed: boolean;
  downloadAllowed: boolean;
  licenseName: string;
  termsUrl: string;
  rightsVerifiedAt: string | null;
};

export type QuranDataset = {
  manifest: QuranEditionManifest;
  surahs: readonly SurahMetadata[];
  ayahs: readonly QuranAyahRecord[];
  translationEditions: readonly TranslationEdition[];
  translationAyahs: readonly TranslationAyahRecord[];
  audioSources?: readonly QuranAudioSource[];
};

export type ValidationIssue = {
  code: string;
  path: string;
  message: string;
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/;
const SHA256 = /^[a-f0-9]{64}$/;

function isValidDate(value: string | null): boolean {
  if (value === null || !ISO_DATE.test(value)) return false;
  const datePart = value.slice(0, 10);
  const [year, month, day] = datePart.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return false;
  return !Number.isNaN(Date.parse(value));
}
function validateRights(rights: SourceRights, path: string, issues: ValidationIssue[]): void {
  if (!rights.licenseName.trim()) {
    issues.push({ code: "rights.license_missing", path: `${path}.licenseName`, message: "A named license or explicit permission record is required." });
  }
  if (!rights.termsUrl.startsWith("https://")) {
    issues.push({ code: "rights.terms_url_invalid", path: `${path}.termsUrl`, message: "Rights evidence must use an HTTPS URL." });
  }
  if (!isValidDate(rights.verifiedAt)) {
    issues.push({ code: "rights.not_verified", path: `${path}.verifiedAt`, message: "Rights must have a dated verification record." });
  }
  if (!rights.displayAllowed) {
    issues.push({ code: "rights.display_not_allowed", path: `${path}.displayAllowed`, message: "The source does not permit display in the reader." });
  }
  if (!rights.redistributionAllowed) {
    issues.push({ code: "rights.redistribution_not_allowed", path: `${path}.redistributionAllowed`, message: "Static hosting requires explicit permission to redistribute the source snapshot." });
  }
}
export function validateQuranDataset(dataset: QuranDataset): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { manifest } = dataset;

  if (!manifest.id.trim()) issues.push({ code: "manifest.id_missing", path: "manifest.id", message: "Edition ID is required." });
  if (!manifest.editionName.trim()) issues.push({ code: "manifest.edition_missing", path: "manifest.editionName", message: "Edition name is required." });
  if (!manifest.sourceName.trim() || !manifest.sourceUrl.startsWith("https://")) {
    issues.push({ code: "manifest.source_invalid", path: "manifest.sourceUrl", message: "A named source and HTTPS source URL are required." });
  }
  if (!manifest.sourceRevision.trim()) issues.push({ code: "manifest.revision_missing", path: "manifest.sourceRevision", message: "A pinned source revision is required for reproducibility." });
  if (!SHA256.test(manifest.sha256)) issues.push({ code: "manifest.checksum_invalid", path: "manifest.sha256", message: "The source snapshot must declare a SHA-256 checksum." });
  validateRights(manifest.rights, "manifest.rights", issues);

  if (manifest.editorialReview.status !== "verified") {
    issues.push({ code: "review.not_verified", path: "manifest.editorialReview.status", message: "Independent editorial verification is a release requirement." });
  } else if (
    !manifest.editorialReview.reviewerName?.trim() ||
    !manifest.editorialReview.referenceDescription?.trim() ||
    !isValidDate(manifest.editorialReview.reviewedAt)
  ) {
    issues.push({ code: "review.record_incomplete", path: "manifest.editorialReview", message: "Verified review requires reviewer, reference description, and a valid review date." });
  }

  if (dataset.surahs.length === 0) {
    issues.push({ code: "surahs.empty", path: "surahs", message: "The source metadata contains no surahs." });
  }

  const expectedCounts = new Map<number, number>();
  const seenSurahs = new Set<number>();
  dataset.surahs.forEach((surah, index) => {
    const path = `surahs[${index}]`;
    if (!Number.isInteger(surah.number) || surah.number < 1 || seenSurahs.has(surah.number)) {
      issues.push({ code: "surah.number_invalid", path: `${path}.number`, message: "Surah numbers must be unique positive integers." });
    }
    if (surah.number !== index + 1) {
      issues.push({ code: "surah.order_invalid", path: `${path}.number`, message: "Surahs must follow the source's declared canonical order without gaps." });
    }
    if (!surah.nameArabic.trim()) {
      issues.push({ code: "surah.name_missing", path: `${path}.nameArabic`, message: "Arabic surah name is required." });
    }
    if (!Number.isInteger(surah.expectedAyahCount) || surah.expectedAyahCount < 1) {
      issues.push({ code: "surah.ayah_count_invalid", path: `${path}.expectedAyahCount`, message: "Expected ayah count must be a positive integer from the pinned source metadata." });
    }
    seenSurahs.add(surah.number);
    expectedCounts.set(surah.number, surah.expectedAyahCount);
  });

  const ayahCounts = new Map<number, number>();
  const seenAyahs = new Set<string>();
  dataset.ayahs.forEach((ayah, index) => {
    const path = `ayahs[${index}]`;
    const key = `${ayah.surahNumber}:${ayah.ayahNumber}`;
    if (!expectedCounts.has(ayah.surahNumber)) {
      issues.push({ code: "ayah.unknown_surah", path, message: "Ayah refers to a surah absent from the pinned metadata." });
    }
    if (!Number.isInteger(ayah.ayahNumber) || ayah.ayahNumber < 1 || seenAyahs.has(key)) {
      issues.push({ code: "ayah.identity_invalid", path, message: "Ayah identity must be a unique positive surah:ayah pair." });
    }
    if (!ayah.text.trim()) {
      issues.push({ code: "ayah.text_missing", path: `${path}.text`, message: "Ayah display text must not be empty." });
    }
    seenAyahs.add(key);
    ayahCounts.set(ayah.surahNumber, (ayahCounts.get(ayah.surahNumber) ?? 0) + 1);
  });

  dataset.surahs.forEach((surah, index) => {
    const actual = ayahCounts.get(surah.number) ?? 0;
    if (actual !== surah.expectedAyahCount) {
      issues.push({ code: "ayah.count_mismatch", path: `surahs[${index}].expectedAyahCount`, message: `Pinned metadata expects ${surah.expectedAyahCount} records; found ${actual}.` });
    }
    for (let number = 1; number <= actual; number += 1) {
      if (!seenAyahs.has(`${surah.number}:${number}`)) {
        issues.push({ code: "ayah.sequence_gap", path: `surahs[${index}]`, message: `Missing ayah identity ${surah.number}:${number}.` });
        break;
      }
    }
  });

  if (dataset.translationEditions.length === 0) {
    issues.push({ code: "translation.edition_missing", path: "translationEditions", message: "The first reader release requires at least one separately attributed translation edition." });
  }

  const translationIds = new Set<string>();
  dataset.translationEditions.forEach((edition, index) => {
    const path = `translationEditions[${index}]`;
    if (!edition.id.trim() || translationIds.has(edition.id)) {
      issues.push({ code: "translation.id_invalid", path: `${path}.id`, message: "Translation edition IDs must be unique and non-empty." });
    }
    if (!edition.translator.trim() || !edition.editionName.trim() || !edition.language.trim()) {
      issues.push({ code: "translation.attribution_missing", path, message: "Translator, edition name, and language must be attributed." });
    }
    if (!edition.sourceUrl.startsWith("https://")) {
      issues.push({ code: "translation.source_invalid", path: `${path}.sourceUrl`, message: "Translation source must use HTTPS." });
    }
    validateRights(edition.rights, `${path}.rights`, issues);
    if (edition.reviewStatus !== "verified") {
      issues.push({ code: "translation.not_reviewed", path: `${path}.reviewStatus`, message: "Translation requires a separate editorial review." });
    }
    translationIds.add(edition.id);
  });

  const translationKeys = new Set<string>();
  dataset.translationAyahs.forEach((record, index) => {
    const path = `translationAyahs[${index}]`;
    const key = `${record.translationEditionId}:${record.surahNumber}:${record.ayahNumber}`;
    if (!translationIds.has(record.translationEditionId) || !seenAyahs.has(`${record.surahNumber}:${record.ayahNumber}`)) {
      issues.push({ code: "translation.orphan_record", path, message: "Translation record must reference an existing edition and ayah." });
    }
    if (translationKeys.has(key)) {
      issues.push({ code: "translation.duplicate_record", path, message: "Translation edition contains a duplicate ayah record." });
    }
    if (!record.text.trim()) {
      issues.push({ code: "translation.text_missing", path: `${path}.text`, message: "Translation text must not be empty." });
    }
    translationKeys.add(key);
  });

  dataset.translationEditions.forEach((edition, index) => {
    const records = dataset.translationAyahs.filter((record) => record.translationEditionId === edition.id);
    if (records.length !== dataset.ayahs.length) {
      issues.push({ code: "translation.coverage_incomplete", path: `translationEditions[${index}]`, message: "Each translation edition must cover every ayah in the selected corpus before release." });
    }
  });

  dataset.audioSources?.forEach((source, index) => {
    const path = `audioSources[${index}]`;
    if (!source.id.trim() || !source.reciter.trim() || !source.sourceUrl.startsWith("https://")) {
      issues.push({ code: "audio.source_invalid", path, message: "Audio source requires an ID, reciter attribution, and HTTPS URL." });
    }
    if (!source.licenseName.trim() || !source.termsUrl.startsWith("https://") || !isValidDate(source.rightsVerifiedAt)) {
      issues.push({ code: "audio.rights_unverified", path, message: "Audio rights must be documented and dated." });
    }
  });

  return issues;
}

export function getQuranReleaseBlockers(dataset: QuranDataset): string[] {
  return validateQuranDataset(dataset).map((issue) => `${issue.code}: ${issue.message}`);
}
