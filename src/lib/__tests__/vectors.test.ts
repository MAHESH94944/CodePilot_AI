import { describe, expect, it } from 'vitest';
import { assertVectorDimensions, toVectorLiteral } from '../vectors';

describe('assertVectorDimensions', () => {
  it('passes when dimensions match', () => {
    expect(() => assertVectorDimensions([1, 2, 3], 3)).not.toThrow();
  });
  it('throws on mismatch', () => {
    expect(() => assertVectorDimensions([1, 2], 3)).toThrow(/dimension mismatch/i);
  });
});

describe('toVectorLiteral', () => {
  it('formats a pgvector literal', () => {
    expect(toVectorLiteral([1, 2, 3])).toBe('[1,2,3]');
  });
});
