import { checkTrainingText } from "./markdown.ts";
import { matchingReadings, localSeriesTerms, withReadings } from "./series.ts";
import { sumTerms } from "./interpretation.ts";
import type { Reading } from "./interpretation.ts";
import type { DistanceCheck } from "./series.ts";

// For fully understood passages, compare individual distances in their order.
// A mixed or exceptionally large interpretation is left for human review.
function orderedDistances(check: DistanceCheck): string | undefined {
  const entries = [
    ...check.series.map((row) => ({ line: row.line, terms: row.reading?.terms ?? [{ rounds: 1, count: row.count, meters: row.meters }] })),
    ...check.questions.filter(({ localOnly }) => !localOnly).map((question) => ({ line: question.line, terms: localSeriesTerms(question.source) })),
  ].sort((a, b) => a.line - b.line);
  const distances: number[] = [];
  for (const { terms } of entries) {
    if (!terms?.length || terms.some((term) => term.rounds !== terms[0]!.rounds)) return undefined;
    for (let round = 0; round < terms[0]!.rounds; round++) {
      for (const term of terms) {
        if (distances.length + term.count > 4000) return undefined;
        for (let index = 0; index < term.count; index++) distances.push(term.meters);
      }
    }
  }
  return JSON.stringify(distances);
}

function preservesCoachingAnnotations(before: DistanceCheck, after: DistanceCheck): boolean {
  const candidates = [...after.series];
  for (const row of before.series) {
    if (!row.zone && !row.intensity && !row.restNotation && !row.sendoffNotation && !row.details?.length) continue;
    const index = candidates.findIndex((candidate) => candidate.count === row.count && candidate.meters === row.meters &&
      candidate.zone === row.zone && candidate.intensity === row.intensity && candidate.restNotation === row.restNotation &&
      candidate.sendoffNotation === row.sendoffNotation &&
      JSON.stringify(candidate.details?.map(({ text }) => text) ?? []) === JSON.stringify(row.details?.map(({ text }) => text) ?? []));
    if (index < 0) return false;
    candidates.splice(index, 1);
  }
  return true;
}

// Only ask for a different notation when the passage already contains meters.
// Missing units, optional distances and other local-only questions stay open.
export function reviewAssistantDraft(text: string, readings: Reading[] = []) {
  const raw = checkTrainingText(text);
  const accepted = matchingReadings(raw, readings);
  const check = withReadings(raw, accepted);
  const repairable = check.questions.filter(({ source, localOnly }) => !localOnly && /\d\s*m(?:eter)?\b/i.test(source));
  const statedTotals = [...text.matchAll(/(?:gesamt(?:strecke|umfang)?|schwimmumfang|insgesamt|summe)\s*[:=·-]?\s*(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:\s*m(?:eter)?\b)/gi)]
    .map((match) => Number(match[1]!.replace(/[.\s]/g, "")));
  const localEstimates = check.questions.filter(({ localOnly }) => !localOnly).map(({ source }) => localSeriesTerms(source));
  const comparableTotal = localEstimates.every(Boolean)
    ? check.total + localEstimates.reduce((sum, terms) => sum + sumTerms(terms!), 0) : undefined;
  return { raw, check, accepted, repairable, statedTotals, comparableTotal };
}

export function newAssistantIssues(text: string, baseline: string, readings: Reading[] = []) {
  const previous = new Set(reviewAssistantDraft(baseline, readings).check.questions.map(({ source }) => source));
  const review = reviewAssistantDraft(text, readings);
  return {
    repairable: review.repairable.filter(({ source }) => !previous.has(source)),
    protectedSources: review.check.questions.map(({ source }) => source).filter((source) => previous.has(source)),
  };
}

// This protects measurable facts, not the meaning of free text. The original
// is retained for review whenever an automatically rewritten draft is shown.
export function acceptAssistantRewrite(original: string, revised: string, readings: Reading[] = [], protectedSources: string[] = []): boolean {
  if (!revised.trim() || revised.trim() === original.trim()) return false;
  const before = reviewAssistantDraft(original, readings);
  const after = reviewAssistantDraft(revised, readings);
  if (after.repairable.length >= before.repairable.length || after.check.questions.length > before.check.questions.length) return false;
  const retainsSource = (source: string) => after.raw.questions.some((question) => question.source === source);
  if (before.accepted.some(({ source }) => !retainsSource(source))) return false;
  if (protectedSources.some((source) => !retainsSource(source))) return false;
  if (before.check.questions.some(({ source, localOnly }) => localOnly && !retainsSource(source))) return false;
  if (!preservesCoachingAnnotations(before.check, after.check)) return false;
  if (after.check.total < before.check.total) return false;
  if (before.comparableTotal !== undefined && after.comparableTotal !== before.comparableTotal) return false;
  const order = orderedDistances(before.check);
  if (order !== undefined && orderedDistances(after.check) !== order) return false;
  return true;
}
