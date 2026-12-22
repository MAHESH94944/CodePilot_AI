// Parse and validate [path:start-end] citations against retrieved context, so an
// answer can never cite a file/line range that was not actually retrieved.

export type RetrievedRange = { filePath: string; startLine: number; endLine: number };
export type Citation = { raw: string; path: string; startLine: number; endLine: number };

const CITATION_RE = /\[([^\]\s:]+):(\d+)-(\d+)\]/g;

export function parseCitations(answer: string): Citation[] {
  const out: Citation[] = [];
  for (const m of answer.matchAll(CITATION_RE)) {
    out.push({ raw: m[0], path: m[1], startLine: Number(m[2]), endLine: Number(m[3]) });
  }
  return out;
}

/**
 * A citation is valid when its path matches a retrieved chunk and its line range
 * sits within that chunk's range (and start <= end).
 */
export function validateCitations(
  citations: Citation[],
  context: RetrievedRange[],
): { valid: Citation[]; invalid: Citation[] } {
  const valid: Citation[] = [];
  const invalid: Citation[] = [];
  for (const c of citations) {
    const ok =
      c.startLine <= c.endLine &&
      context.some(
        (ch) => ch.filePath === c.path && c.startLine >= ch.startLine && c.endLine <= ch.endLine,
      );
    (ok ? valid : invalid).push(c);
  }
  return { valid, invalid };
}
