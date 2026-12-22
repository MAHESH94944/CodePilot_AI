// Hybrid-retrieval ranking utilities: Reciprocal Rank Fusion (RRF) and dedup.
// Pure functions so ranking behavior is unit-tested independently of the DB.

/**
 * Reciprocal Rank Fusion over several ranked lists.
 * score(item) = sum over lists of 1 / (k + rank), rank starting at 1.
 * Returns items ordered by fused score (desc). First occurrence of each key wins
 * as the representative item.
 */
export function reciprocalRankFusion<T>(
  lists: T[][],
  keyOf: (item: T) => string,
  k = 60,
): T[] {
  const score = new Map<string, number>();
  const rep = new Map<string, T>();
  for (const list of lists) {
    list.forEach((item, idx) => {
      const key = keyOf(item);
      score.set(key, (score.get(key) ?? 0) + 1 / (k + idx + 1));
      if (!rep.has(key)) rep.set(key, item);
    });
  }
  return [...score.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => rep.get(key) as T);
}

/** Keep the first item for each key, preserving order. */
export function dedupeByKey<T>(items: T[], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const key = keyOf(item);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}
