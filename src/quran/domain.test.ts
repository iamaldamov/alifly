import { describe, expect, it } from "vitest";
import { getQuranReleaseBlockers, validateQuranDataset, type QuranDataset } from "./domain";

function validSyntheticDataset(): QuranDataset {
  const rights = {
    displayAllowed: true,
    redistributionAllowed: true,
    licenseName: "Synthetic test permission",
    termsUrl: "https://example.test/terms",
    verifiedAt: "2027-01-01",
  };
  return {
    manifest: {
      id: "synthetic-fixture",
      editionName: "Synthetic fixture only",
      sourceName: "Test fixture",
      sourceUrl: "https://example.test/source",
      sourceRevision: "fixture-v1",
      sha256: "a".repeat(64),
      rights,
      editorialReview: {
        status: "verified",
        reviewerName: "Test reviewer",
        reviewedAt: "2027-01-01",
        referenceDescription: "Synthetic test data; not scripture.",
      },
    },
    surahs: [{ number: 1, nameArabic: "synthetic-name", expectedAyahCount: 2 }],
    ayahs: [
      { surahNumber: 1, ayahNumber: 1, text: "synthetic-fixture-text-one" },
      { surahNumber: 1, ayahNumber: 2, text: "synthetic-fixture-text-two" },
    ],
    translationEditions: [{
      id: "synthetic-translation",
      language: "xx",
      translator: "Test translator",
      editionName: "Synthetic translation fixture",
      sourceUrl: "https://example.test/translation",
      rights,
      reviewStatus: "verified",
    }],
    translationAyahs: [
      { translationEditionId: "synthetic-translation", surahNumber: 1, ayahNumber: 1, text: "synthetic-translation-one" },
      { translationEditionId: "synthetic-translation", surahNumber: 1, ayahNumber: 2, text: "synthetic-translation-two" },
    ],
  };
}

describe("Quran dataset integrity", () => {
  it("accepts a complete synthetic fixture without treating it as Quran content", () => {
    expect(validateQuranDataset(validSyntheticDataset())).toEqual([]);
  });

  it("does not mutate source text or normalize Arabic content", () => {
    const dataset = validSyntheticDataset();
    const original = dataset.ayahs[0].text;
    validateQuranDataset(dataset);
    expect(dataset.ayahs[0].text).toBe(original);
  });

  it("blocks an unpinned or malformed source checksum", () => {
    const dataset = validSyntheticDataset();
    dataset.manifest.sha256 = "not-a-checksum";
    expect(validateQuranDataset(dataset).some((issue) => issue.code === "manifest.checksum_invalid")).toBe(true);
  });

  it("blocks missing ayahs and duplicate identities", () => {
    const dataset = validSyntheticDataset();
    dataset.ayahs = [dataset.ayahs[0], dataset.ayahs[0]];
    const codes = validateQuranDataset(dataset).map((issue) => issue.code);
    expect(codes).toContain("ayah.identity_invalid");
    expect(codes).toContain("ayah.count_mismatch");
    expect(codes).toContain("ayah.sequence_gap");
  });

  it("blocks a corpus whose source-provided ayah count is incomplete", () => {
    const dataset = validSyntheticDataset();
    dataset.ayahs = dataset.ayahs.slice(0, 1);
    expect(validateQuranDataset(dataset).some((issue) => issue.code === "ayah.count_mismatch")).toBe(true);
  });

  it("keeps translation attribution, rights, review, and coverage independent", () => {
    const dataset = validSyntheticDataset();
    dataset.translationEditions[0].reviewStatus = "not-reviewed";
    dataset.translationEditions[0].rights.displayAllowed = false;
    dataset.translationAyahs = dataset.translationAyahs.slice(0, -1);
    const codes = validateQuranDataset(dataset).map((issue) => issue.code);
    expect(codes).toContain("translation.not_reviewed");
    expect(codes).toContain("rights.display_not_allowed");
    expect(codes).toContain("translation.coverage_incomplete");
  });

  it("does not treat a streaming permission as permission to download", () => {
    const dataset = validSyntheticDataset();
    dataset.audioSources = [{
      id: "test-recitation",
      reciter: "Test reciter",
      sourceUrl: "https://example.test/audio",
      streamingAllowed: true,
      downloadAllowed: false,
      licenseName: "Streaming-only test permission",
      termsUrl: "https://example.test/audio-terms",
      rightsVerifiedAt: "2027-01-01",
    }];
    expect(validateQuranDataset(dataset)).toEqual([]);
    expect(dataset.audioSources?.[0].downloadAllowed).toBe(false);
  });

  it("rejects impossible dates and missing redistribution permission", () => {
    const dataset = validSyntheticDataset();
    dataset.manifest.rights.verifiedAt = "2027-02-31";
    dataset.manifest.rights.redistributionAllowed = false;
    const codes = validateQuranDataset(dataset).map((issue) => issue.code);
    expect(codes).toContain("rights.not_verified");
    expect(codes).toContain("rights.redistribution_not_allowed");
  });

  it("requires at least one separately attributed translation edition", () => {
    const dataset = validSyntheticDataset();
    dataset.translationEditions = [];
    dataset.translationAyahs = [];
    expect(validateQuranDataset(dataset).some((issue) => issue.code === "translation.edition_missing")).toBe(true);
  });

  it("returns release blockers instead of implying a partial dataset is ready", () => {
    const dataset = validSyntheticDataset();
    dataset.manifest.editorialReview.status = "in-review";
    expect(getQuranReleaseBlockers(dataset).some((blocker) => blocker.startsWith("review.not_verified"))).toBe(true);
  });
});
