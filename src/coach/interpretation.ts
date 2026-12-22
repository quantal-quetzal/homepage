// Confirmed readings are bound to an exact source passage. Never execute model
// output as an expression. Sums and products are always calculated here.
export type Term = { rounds: number; count: number; meters: number };
export type Reading = { source: string; terms: Term[]; origin: "ai" | "local" | "memory" };
export type Passage = { line: number; end: number; reason: string; source: string; localOnly?: boolean };

export const meterNumber = "\\d+(?:[.,]\\d{1,2})?";
export const parseMeters = (value: string) => Number(value.replace(",", "."));

export function validTerms(source: string, terms: unknown): terms is Term[] {
  if (!Array.isArray(terms) || !terms.length || terms.length > 20) return false;
  const numbers = new Set(source.match(new RegExp(meterNumber, "g"))?.map(parseMeters));
  return terms.every((part) => {
    if (!part || typeof part !== "object") return false;
    const { rounds, count, meters } = part;
    return [rounds, count].every((n) => Number.isSafeInteger(n) && n > 0) &&
      Number.isFinite(meters) && meters > 0 && Math.abs(meters * 100 - Math.round(meters * 100)) < 1e-8 &&
      rounds <= 100 && count <= 1000 && meters <= 100000 &&
      (rounds === 1 || numbers.has(rounds)) && (count === 1 || numbers.has(count)) && numbers.has(meters);
  }) && sumTerms(terms) <= 1000000;
}

export function validModelTerms(source: string, terms: unknown): terms is Term[] {
  const distances = new Set(Array.from(source.matchAll(new RegExp(`(?<![\\d.,])(${meterNumber})\\s*m(?:eter)?\\b`, "gi")), (match) => parseMeters(match[1]!)));
  return validTerms(source, terms) && terms.every(({ meters }) => distances.has(meters));
}

export function validReading(value: unknown): value is Reading {
  if (!value || typeof value !== "object") return false;
  const { source, terms, origin } = value as Reading;
  return typeof source === "string" && source.length <= 800 && ["local", "memory", "ai"].includes(origin) &&
    (origin === "ai" ? validModelTerms(source, terms) : validTerms(source, terms));
}

export const sumTerms = (terms: Term[]) => terms.reduce((sum, term) => sum + term.rounds * term.count * Math.round(term.meters * 100), 0) / 100;
export const formula = (terms: Term[]) => terms.map(({ rounds, count, meters }) =>
  [rounds, count].filter((n) => n > 1).map(String).concat(String(meters).replace(".", ",")).join(" × ") + " m").join(" + ");

export function complete(source: string) {
  return source.length <= 800 && /\d/.test(source) &&
    (source.match(/\(/g)?.length ?? 0) === (source.match(/\)/g)?.length ?? 0) &&
    !/(?:[+×:;,/=(–-]|\d\s*x|\+\s*\d+|\b(?:bz|p|pause|abgang|runden?|mal|bis|und)|\bp\s*\d+)\s*$/i.test(source.replace(/(Stationen[^\n]*\bm)\s*:\s*$/i, "$1"));
}

// A missing unit is a decision for the coach, not an invitation to guess.
export function localTerms(source: string): Term[] | null {
  const stations = new RegExp(
    `^(?:(\\d+)\\s*[x×]\\s*)?(\\d+)\\s+Stationen,?\\s+jeweils\\s+(?:(\\d+)\\s*[x×]\\s*)?(${meterNumber})\\s*m(?:eter)?\\s*[:.]?$`, "i",
  ).exec(source);
  if (stations && !(stations[1] && stations[3])) {
    const terms = [{ rounds: Number(stations[1] ?? stations[3] ?? 1), count: Number(stations[2]), meters: parseMeters(stations[4]!) }];
    return validTerms(source, terms) ? terms : null;
  }
  if (new RegExp(`^${meterNumber}\\s*m(?:eter)?$`, "i").test(source)) return null;
  const match = /^(?:(\d+)\s*[x×]\s*)?(\d+)(?:\s+|$)/i.exec(source);
  if (!match || /\d/.test(source.slice(match[0].length).replace(/\b(?:p|bz|pause)\s*\d+\s*s?\b/gi, ""))) return null;
  const terms = [{ rounds: 1, count: Number(match[1] ?? 1), meters: Number(match[2]) }];
  return validTerms(source, terms) ? terms : null;
}

export function canAsk(source: string) {
  return complete(source) && !/^\d+\s*[x×]\s*\d+\s*[x×]\s*\d+\s*m\s*$/i.test(source) && !localTerms(source) && /\d+\s*m(?:eter)?\b/i.test(source) &&
    !/\d[.,]\d+\s*m\b/i.test(source);
}
