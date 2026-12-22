// Vector helpers. Keep embedding dimensions consistent with the DB schema so
// incompatible models/dimensions can never be mixed silently.

export function assertVectorDimensions(vector: number[], expected: number): void {
  if (vector.length !== expected) {
    throw new Error(
      `Embedding dimension mismatch: got ${vector.length}, expected ${expected}. ` +
        `Re-embed with a matching model or migrate the schema and vectors together.`,
    );
  }
}

/** Render a numeric vector as a pgvector literal: [a,b,c]. */
export function toVectorLiteral(vector: number[]): string {
  return `[${vector.join(',')}]`;
}
