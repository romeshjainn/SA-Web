/**
 * "Fuzzy-ish" subsequence matcher for the command palette. Every query character must appear
 * in order; contiguous runs, word starts and an early first hit score higher.
 */
export interface FuzzyMatch {
  score: number;
  /** Indices in `text` that matched, for highlighting. */
  indices: number[];
}

const WORD_BOUNDARY = /[\s\-_/.]/;

export function fuzzyMatch(query: string, text: string): FuzzyMatch | null {
  const q = query.trim().toLowerCase();
  if (q.length === 0) return { score: 0, indices: [] };
  const t = text.toLowerCase();

  const indices: number[] = [];
  let score = 0;
  let from = 0;
  let prev = -2;
  for (const ch of q) {
    if (ch === " ") continue;
    const at = t.indexOf(ch, from);
    if (at === -1) return null;
    indices.push(at);
    score += 1;
    if (at === prev + 1) score += 3;
    if (at === 0 || WORD_BOUNDARY.test(t[at - 1] ?? "")) score += 4;
    prev = at;
    from = at + 1;
  }
  const first = indices[0] ?? 0;
  score -= Math.min(first, 10) * 0.25;
  if (t.startsWith(q)) score += 6;
  return { score, indices };
}

/** Split `text` into plain/highlighted segments from match indices. */
export function highlightSegments(text: string, indices: readonly number[]): { text: string; match: boolean }[] {
  if (indices.length === 0) return [{ text, match: false }];
  const hit = new Set(indices);
  const out: { text: string; match: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const match = hit.has(i);
    const last = out[out.length - 1];
    if (last && last.match === match) last.text += text[i];
    else out.push({ text: text[i] ?? "", match });
  }
  return out;
}
