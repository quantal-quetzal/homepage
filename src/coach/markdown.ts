import MarkdownIt from "markdown-it";
import type { Reading } from "./interpretation.ts";
import { checkSeries, withReadings, distanceLabel, seriesLabel } from "./series.ts";
import type { Series } from "./series.ts";

const markdown = new MarkdownIt({ html: false, breaks: true, linkify: false }).disable("image");

// Use Markdown's own block boundaries so headings, tables, quotations and code
// examples never turn into additional training distances.
function analyze(text: string, readings: Reading[] = []) {
  const original = text.split(/\r?\n/);
  let tokens = markdown.parse(text, {});
  // Markdown permits an unindented line to continue the previous list item.
  // A definite series on such a line is instead a new training paragraph.
  const breaks = new Set<number>();
  let listDepth = 0;
  let quoted = 0;
  for (const [index, token] of tokens.entries()) {
    if (token.type === "bullet_list_open" || token.type === "ordered_list_open") listDepth++;
    if (token.type === "bullet_list_close" || token.type === "ordered_list_close") listDepth--;
    if (token.type === "blockquote_open") quoted++;
    if (token.type === "blockquote_close") quoted--;
    if (token.type !== "inline" || tokens[index - 1]?.type !== "paragraph_open" ||
        !listDepth || quoted || !token.map) continue;
    token.content.split("\n").slice(1).forEach((value, offset) => {
      const line = token.map![0] + offset + 1;
      if (/^\S/.test(original[line] ?? "") && checkSeries([{ line: line + 1, text: value }]).series.length) breaks.add(line);
    });
  }
  if (breaks.size) {
    const expanded: string[] = [];
    const boundaries: number[] = [];
    original.forEach((value, index) => {
      if (breaks.has(index)) { boundaries.push(index); expanded.push(""); }
      boundaries.push(index);
      expanded.push(value);
    });
    boundaries.push(original.length);
    tokens = markdown.parse(expanded.join("\n"), {});
    for (const token of tokens) if (token.map) token.map = [boundaries[token.map[0]]!, boundaries[token.map[1]]!];
  }
  const lines: { line: number; text: string; wrapped?: boolean; alignedTotal?: boolean }[] = [];
  let quoteDepth = 0;
  for (const [index, token] of tokens.entries()) {
    if (token.type === "blockquote_open") quoteDepth++;
    if (token.type === "blockquote_close") quoteDepth--;
    if (quoteDepth || token.type !== "inline" || tokens[index - 1]?.type !== "paragraph_open" || !token.map) continue;
    const first = token.map[0];
    token.content.split("\n").forEach((text, offset) => {
      const rawLine = original[first + offset] ?? "";
      const alignedTotal = /^ {8,}\d+(?:[.,]\d{1,2})?\s*m\s*$/i.test(rawLine);
      const wrapped = !alignedTotal && offset > 0 && tokens[index - 1]?.level === 0 && /^ {4,}\S/.test(rawLine);
      lines.push({ line: first + offset + 1, text, ...(wrapped ? { wrapped } : {}), ...(alignedTotal ? { alignedTotal } : {}) });
    });
  }
  const check = withReadings(checkSeries(lines), readings);
  const details = new Map<number, { from: number; to: number }>();
  for (const [index, token] of tokens.entries()) {
    if (!/^(?:bullet_list|ordered_list)_open$/.test(token.type) || token.level !== 0 || !token.map ||
        tokens[index - 1]?.type !== "paragraph_close") continue;
    const previous = tokens[index - 2];
    if (previous?.type !== "inline" || !previous.map) continue;
    const gap = token.map[0] - previous.map[1];
    if (gap !== 0 && !(gap === 1 && /:\s*$/.test(original[previous.map[1] - 1] ?? ""))) continue;
    const row = check.series.find((item) => item.line === previous.map![1] && !item.reading);
    if (!row) continue;
    const [first, last] = token.map;
    if (check.series.some((item) => item.line > first && item.line <= last) ||
        check.questions.some((item) => item.line <= last && item.end > first)) continue;
    const end = tokens.findIndex((item, i) => i > index && item.level === 0 && item.type === token.type.replace("_open", "_close"));
    if (end < 0) continue;
    const items = tokens.slice(index + 1, end).flatMap((item) =>
      item.type === "inline" && item.map ? [{ line: item.map[0] + 1, text: item.content }] : []);
    if (!items.length) continue;
    row.details = items;
    details.set(row.line, { from: index, to: end + 1 });
  }
  return { tokens, check, details };
}

export const checkTrainingText = (text: string) => analyze(text).check;
export const renderPlainTrainingText = (text: string) => markdown.render(text);

function seriesRow(row: Series, options?: { lineOffset: number; live: boolean }) {
  const effort = [row.zone && "BZ " + row.zone, row.intensity].filter(Boolean).map((value) => markdown.utils.escapeHtml(value!)).join(" · ");
  const timing = [row.restNotation, row.sendoffNotation].filter((value): value is string => Boolean(value)).map(markdown.utils.escapeHtml).join(" · ");
  const content = `<strong>${seriesLabel(row)}</strong><span>${markdown.renderInline(row.task)}</span><span class="coach-series-intensity">${effort}</span><span class="coach-series-timing">${timing}</span><b>${distanceLabel(row.distance)}</b>`;
  return options?.live
    ? `<button type="button" class="coach-live-row" data-line="${options.lineOffset + row.line}" title="Im Text bearbeiten">${content}</button>`
    : `<div class="coach-series-row">${content}</div>`;
}

// One renderer for the editor, paper, HTML and Docs. Preserve other Markdown
// blocks, including the layout of lists, even when they contribute distances.
export function renderTrainingText(text: string, readings: Reading[] = [], options?: { lineOffset: number; live: boolean }) {
  const { tokens, check, details } = analyze(text, readings);
  const render = (from: number, to: number) => markdown.renderer.render(tokens.slice(from, to), markdown.options, {});
  if (!check.series.length) return render(0, tokens.length);
  const byLine = new Map(check.series.filter((row) => !row.reading).map((row) => [row.line, row]));
  let start = 0;
  let html = "";
  for (const [index, token] of tokens.entries()) {
    if (token.type !== "paragraph_open" || token.level !== 0 || !token.map) continue;
    const first = token.map[0];
    const lines = tokens[index + 1]!.content.split("\n");
    if (!lines.some((_, offset) => byLine.has(first + offset + 1))) continue;
    html += render(start, index);
    // Replace the paragraph_open, inline and paragraph_close tokens together.
    start = index + 3;
    let rows: Series[] = [];
    let prose: string[] = [];
    const flush = () => {
      if (rows.length) html += rows.map((row) => {
        const list = details.get(row.line);
        return list ? `<div class="coach-series-group">${seriesRow(row, options)}<div class="coach-series-details">${render(list.from, list.to)}</div></div>` : seriesRow(row, options);
      }).join("");
      if (prose.length) {
        const content = prose.join("\n");
        const tag = /^(?:einschwimmen|ausschwimmen|aufwärmen|hauptteil|abschluss|ausklang):?$/i.test(content.trim()) ? "h4" : "p";
        html += `<${tag}>${markdown.renderInline(content)}</${tag}>`;
      }
      rows = [];
      prose = [];
    };
    lines.forEach((value, offset) => {
      const row = byLine.get(first + offset + 1);
      if (row) {
        if (prose.length) flush();
        rows.push(row);
      } else {
        if (rows.length) flush();
        prose.push(value);
      }
    });
    flush();
    const finalRow = byLine.get(first + lines.length);
    const list = finalRow && details.get(finalRow.line);
    if (list) start = list.to;
  }
  if (options?.live) return html + render(start, tokens.length);
  return html + render(start, tokens.length) +
    `<p class="coach-distance"><strong>${check.questions.length ? "Zwischensumme" : "Strecke"} · ${distanceLabel(check.total)}</strong></p>`;
}
