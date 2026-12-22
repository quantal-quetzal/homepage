export type LineEdit = { from: number; to: number; text: string; cursor: number };

export function applyMarkdownEdit(field: HTMLTextAreaElement, edit: LineEdit, fallback: (value: string) => void) {
  field.setSelectionRange(edit.from, edit.to);
  // insertText retains the native undo history in browsers that support it.
  if (typeof document.execCommand === "function" && document.execCommand("insertText", false, edit.text)) return;
  fallback(field.value.slice(0, edit.from) + edit.text + field.value.slice(edit.to));
  requestAnimationFrame(() => { field.focus(); field.setSelectionRange(edit.cursor, edit.cursor); });
}

// Return null when the browser's ordinary newline already does the right thing.
export function continueMarkdownLine(text: string, start: number, end: number): LineEdit | null {
  const lineStart = start === 0 ? 0 : text.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = text.indexOf("\n", start);
  const lineEnd = nextBreak < 0 ? text.length : nextBreak;
  const line = text.slice(lineStart, lineEnd);
  const indentation = /^[ \t]*/.exec(line)![0];
  const marker = /^([ \t]*)(?:([-+*])([ \t]+)|(\d+)([.)])([ \t]+))/.exec(line);
  if (marker && start >= lineStart + marker[0].length) {
    if (start === end && start === lineEnd && !line.slice(marker[0].length).trim()) {
      return { from: lineStart, to: start, text: indentation, cursor: lineStart + indentation.length };
    }
    let prefix = marker[0];
    if (marker[4]) {
      const number = Number(marker[4]);
      if (Number.isSafeInteger(number) && number < Number.MAX_SAFE_INTEGER) {
        prefix = marker[1] + String(number + 1).padStart(marker[4].length, "0") + marker[5] + marker[6];
      }
    }
    return { from: start, to: end, text: "\n" + prefix, cursor: start + 1 + prefix.length };
  }
  const prefix = indentation.slice(0, Math.min(indentation.length, start - lineStart));
  return prefix ? { from: start, to: end, text: "\n" + prefix, cursor: start + 1 + prefix.length } : null;
}
