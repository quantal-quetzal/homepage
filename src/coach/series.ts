import { localTerms, meterNumber, parseMeters, sumTerms, validReading } from "./interpretation.ts";
import type { Passage, Reading, Term } from "./interpretation.ts";

export type Series = {
  line: number;
  count: number;
  meters: number;
  distance: number;
  total: number;
  task: string;
  zone: string;
  rest: string;
  sendoff?: string;
  intensity?: string;
  restNotation?: string;
  sendoffNotation?: string;
  details?: { line: number; text: string }[];
  reading?: Reading;
  expression?: string;
};

export type DistanceCheck = {
  series: Series[];
  questions: Passage[];
  total: number;
};

const german = new Intl.NumberFormat("de-DE");
const addMeters = (a: number, b: number) => (Math.round(a * 100) + Math.round(b * 100)) / 100;
export const distanceLabel = (meters: number) => german.format(meters) + " m";
export const seriesLabel = (row: Series) =>
  row.expression ?? ((row.count > 1 ? german.format(row.count) + " × " : "") + distanceLabel(row.meters));

const prefix = new RegExp(`^(?:(\\d+)\\s*[x×*]\\s*)?(?:(\\d+)\\s*[x×*]\\s*)?(${meterNumber})\\s*m(?:eter)?(?=$|[\\s.,;:()–—+/-])`, "i");
const bareMeters = new RegExp(`^(${meterNumber})\\s*m(?:eter)?$`, "i");
const pyramid = /^(\d+(?:\s*[,–-]\s*\d+){2,})\s*m\s*:\s*(?=.*\bpyramide\b)/i;
const subtotal = /^(?:gesamt(?:strecke|umfang)?|insgesamt|summe|zwischensumme|total)\b|^[Σ∑=]/i;
const unitTime = String.raw`\d+(?:[.,:]\d+)?\s*(?:min(?:uten?)?|sek(?:unden?)?\.?|s|[″"”]|[′'’]{1,2})`;
const timingEnd = String.raw`(?=$|[\s,;]|\.(?:\s|$))`;
const pause = new RegExp(`(?:^|[\\s,;])(?:pause|p\\.?)\\s*[:=]?\\s*(${unitTime})${timingEnd}|(?:^|[\\s,;])(${unitTime})\\s*(?:p\\.?|pause)${timingEnd}`, "i");
const sendoff = new RegExp(`(?:^|[\\s,;])(?:@|ab(?:gang)?\\.?\\s*[:=]?|auf\\s+)(\\s*(?:\\d*:\\d{2}|${unitTime}))${timingEnd}`, "i");
// Only recognize explicit training codes or standalone color labels; never
// translate between intensity systems or assign a meaning to a color.
const intensity = /(?:^|[,;]\s*)(GA\s*[12]|EB|WSA|SA|ReKom|weiß|gelb|grün|blau|rot)(?=$|\s*[,;]|\.(?:\s|$))/i;
const zone = /(?:^|[\s,;])bz\s*[:=–-]?\s*([1-8])(?=$|[,;]|\.(?:\s|$)|\s+(?![-–/+]))/i;
const partMeters = new RegExp(`(?<![\\d.,])(${meterNumber})\\s*m(?:eter)?\\b`, "gi");

type Line = { line: number; text: string; wrapped?: boolean; alignedTotal?: boolean };
const roundsHeading = /^(\d+)\s*(?:(?:runden?|durchgänge|[x×])\s*:?|[x×]\s*folgendes\s*:?)$/i;
const activePause = new RegExp(
  `(?:${meterNumber}\\s*m\\b[^,;@]{0,40}\\bserienpause\\b|\\bserienpause\\s*:?\\s*${meterNumber}\\s*m\\b)`, "i",
);

// Teilstrecken beschreiben die bereits angegebene Strecke. Ein freistehendes
// Plus oder ein Bereich bleibt offen, bis der Coach die Bedeutung bestätigt.
function ambiguousBreakdown(task: string, meters: number, hasColon: boolean) {
  if (/^(?:[+\-/–×x]|bis\b)\s*\d/i.test(task) || /\d+\s*[x×]\s*\d/.test(task)) return true;
  const parts = Array.from(task.matchAll(partMeters), (item) => parseMeters(item[1]!));
  if (!parts.length) return false;
  const sum = parts.reduce(addMeters, 0);
  return sum > meters || parts.some((part) => part >= meters) ||
    !(hasColon || sum === meters || /^\d/.test(task) || /\b(?:je|jeweils|rest|davon|letzten|ersten)\b/i.test(task));
}

export function checkSeries(lines: Line[]): DistanceCheck {
  const result: DistanceCheck = { series: [], questions: [], total: 0 };
  let sectionTotal = 0;
  let sectionHasOpen = false;
  for (let index = 0; index < lines.length; index++) {
    const { line, text, wrapped, alignedTotal } = lines[index]!;
    if (wrapped) continue;
    const value = text.trim();
    const question = (reason: string, last = index, localOnly = false) => {
      const source = lines.slice(index, last + 1).map((item) => (item.wrapped ? "    " : "") + item.text.trim()).join("\n");
      result.questions.push({ line, end: lines[last]!.line, source, reason, ...(localOnly ? { localOnly } : {}) });
      sectionHasOpen = true;
      index = last;
    };
    let following = index;
    while (lines[following + 1]?.wrapped && lines[following + 1]!.line === lines[following]!.line + 1) following++;
    const continuation = lines.slice(index + 1, following + 1).map(({ text }) => text.trim()).join(" ");
    if (subtotal.test(value) || /\b(?:gesamt|insgesamt|summe)\s*$/i.test(value)) {
      sectionTotal = 0;
      sectionHasOpen = false;
      continue;
    }
    const standalone = bareMeters.exec(value);
    const previous = lines[index - 1];
    if (standalone && alignedTotal) {
      sectionTotal = 0;
      sectionHasOpen = false;
      continue;
    }
    if (standalone && sectionTotal > 0) {
      const number = parseMeters(standalone[1]!);
      const separated = previous && line > previous.line + 1;
      if (!sectionHasOpen && number === sectionTotal && separated) {
        sectionTotal = 0;
        continue;
      }
      if (separated && number >= sectionTotal && (index === lines.length - 1 || lines[index + 1]!.line > line + 1)) {
        question("Mögliche Gesamtsumme. Einzelstrecken bitte als Aufgabe beschriften.", index, true);
        sectionTotal = 0;
        sectionHasOpen = false;
        continue;
      }
    }
    if (/^\d+\s*[x×]\s*\(/i.test(value)) {
      let depth = 0;
      let end = index;
      for (; end < lines.length; end++) {
        const part = lines[end]!.text;
        depth += (part.match(/\(/g)?.length ?? 0) - (part.match(/\)/g)?.length ?? 0);
        if (depth <= 0) break;
      }
      question("Wiederholungen", Math.min(end, lines.length - 1));
      continue;
    }
    if (roundsHeading.test(value)) {
      let end = index;
      while (lines[end + 1] && (end === index || lines[end + 1]!.line === lines[end]!.line + 1) &&
        (prefix.test(lines[end + 1]!.text.trim()) || lines[end + 1]!.wrapped) &&
        !bareMeters.test(lines[end + 1]!.text.trim())) end++;
      question("Runden", end);
      continue;
    }
    if (/\b(?:strecke|umfang)\s*(?:ist\s*)?(?:offen|unbekannt|nicht\s+angegeben)\b/i.test(value)) {
      question("Strecke nicht angegeben", following, true);
      continue;
    }
    if (/^\d+(?:\s*[x×]\s*\d+)?\s+Stationen\b/i.test(value) && /\d\s*m\b/i.test(value)) {
      question("Strecke je Station prüfen", index, true);
      continue;
    }
    if (/^(?:optional|wahlweise|ggf\.?)\s*:?\s*\d/i.test(value)) {
      question("Optionaler Umfang. Strecke prüfen.", following, true);
      continue;
    }
    if (/^\d+\s*(?:[-–]|bis)\s*\d+\s*m\b/i.test(value)) {
      question("Variabler Umfang. Strecke prüfen.", following, true);
      continue;
    }
    const match = prefix.exec(value);
    const ladder = pyramid.exec(value);
    if (!match && !ladder) {
      if (/^\d+\s*[x×*]\s*\d+(?:\s|$|[.,;:])/i.test(value) && !/^\d+\s*[x×*]\s*\d+\s*(?:s|sek|min|kg|km)\b/i.test(value)) {
        question("Meterangabe fehlt oder ist unklar");
      } else if (/^\d+(?:[.,]\d+|\s+\d+)\s*m\b/i.test(value)) {
        question("Streckenangabe prüfen", index, true);
      } else if (/^\d{2,5}\s+(?:ein(?:schwimmen)?|aus(?:schwimmen)?|locker|kraul|brust|rücken|technik|sprint|beliebig)\b/i.test(value) ||
          /^(?:\d+\s*(?:mal|[x×])\s*\d+|[^\d]+\s+\d+\s*[x×]\s*\d+)\s*m\b/i.test(value)) {
        question("Strecke zuordnen");
      }
      continue;
    }
    const written = value.slice((match ?? ladder)![0].length).trim();
    let task = written.replace(/^[.,;:]\s*/, "");
    const description = [task, continuation].filter(Boolean).join(" ");
    const rounds = Number(match?.[1] ?? 1);
    const reps = Number(match?.[2] ?? 1);
    const distances = ladder ? ladder[1]!.match(/\d+/g)!.map(Number) : [];
    const meters = match ? parseMeters(match[3]!) : distances.reduce(addMeters, 0);
    const count = rounds * reps;
    const distance = addMeters(0, count * meters);
    if (/^(?:optional|wahlweise|ggf\.?)(?:\s|:)/i.test(task) ||
        /(?:\b(?:optional|wahlweise)|\((?:optional|wahlweise)\))\s*$/i.test(task) ||
        /^(?:[–-]|bis\b)\s*\d/i.test(task)) {
      question("Optionaler oder variabler Umfang. Strecke prüfen.", following, true);
      continue;
    }
    if (activePause.test(description)) {
      question("Aktive Serienpause. Strecke und Anzahl der Pausen separat eintragen.", following, true);
      continue;
    }
    if (match && ambiguousBreakdown(description, meters, written.startsWith(":"))) {
      question("Mehrere Strecken in einer Zeile", following);
      continue;
    }
    if (!count || !meters || !Number.isSafeInteger(Math.round((distance + result.total) * 100))) {
      question("Anzahl und Strecke prüfen");
      continue;
    }
    const bz = zone.exec(task);
    const rest = pause.exec(task);
    const departure = sendoff.exec(task);
    const effort = intensity.exec(task);
    task = task.replace(zone, " ").replace(pause, " ").replace(sendoff, " ").replace(intensity, " ").replace(/[,;]\s*([,;]|$)/g, "$1")
      .replace(/[,;]\s*(?=\.(?:\s|$))/g, "").replace(/\s+\.(?=\s|$)/g, ".")
      .trim().replace(/^[,;]+|[,;]+$/g, "").trim().replace(/^\.$/, "");
    result.total = addMeters(result.total, distance);
    sectionTotal = addMeters(sectionTotal, distance);
    const expression = ladder ? distances.map((part) => german.format(part)).join(" + ") + " m" :
      (match?.[1] && match?.[2] ? german.format(rounds) + " × " + german.format(reps) + " × " + distanceLabel(meters) : undefined);
    result.series.push({ line, count, meters, distance, total: result.total, task,
      zone: bz?.[1] ?? "", rest: rest?.[1] ?? rest?.[2] ?? "",
      ...(rest ? { restNotation: rest[0].replace(/^[\s,;]+/, "") } : {}),
      ...(departure ? { sendoff: departure[1]!.trim(), sendoffNotation: departure[0].replace(/^[\s,;]+/, "") } : {}),
      ...(effort ? { intensity: effort[1]! } : {}), ...(expression ? { expression } : {}) });
  }
  return result;
}

export function withReadings(check: DistanceCheck, readings: Reading[]): DistanceCheck {
  if (!readings.length) return check;
  const known = new Map(readings.filter(validReading).map((row) => [row.source, row]));
  const series = [...check.series];
  const questions = check.questions.filter(({ line, source }) => {
    const reading = known.get(source);
    if (!reading) return true;
    const distance = sumTerms(reading.terms);
    series.push({ line, reading, count: 1, meters: distance, distance, total: 0, task: "", zone: "", rest: "" });
    return false;
  });
  let total = 0;
  const ordered = series.sort((a, b) => a.line - b.line).map((row) => ({ ...row, total: total = addMeters(total, row.distance) }));
  return { series: ordered, questions, total };
}

// Confirmations apply only to the exact passage they were made for.
export function matchingReadings(check: DistanceCheck, readings: Reading[]): Reading[] {
  const sources = new Set(check.questions.map(({ source }) => source));
  return readings.filter((reading) => validReading(reading) && sources.has(reading.source));
}

// The block boundaries are supplied by checkSeries. Offer a local reading only
// when each remaining line resolves to a plain distance or its continuation.
export function localSeriesTerms(source: string): Term[] | null {
  const [heading, ...lines] = source.split("\n");
  const rounds = Number(roundsHeading.exec(heading ?? "")?.[1]);
  if (!rounds || !lines.length) return localTerms(source);
  const input = lines.map((text, index) => ({ text, line: index + 1, wrapped: text.startsWith("    ") }));
  const check = checkSeries(input);
  if (check.questions.length || check.series.some(({ expression }) => expression) ||
      check.series.length !== input.filter(({ wrapped }) => !wrapped).length) return null;
  const terms = check.series.map(({ count, meters }) => ({ rounds, count, meters }));
  const reading: Reading = { origin: "local", source, terms };
  return validReading(reading) ? terms : null;
}
