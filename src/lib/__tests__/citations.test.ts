import { describe, expect, it } from 'vitest';
import { parseCitations, validateCitations } from '../citations';

describe('parseCitations', () => {
  it('extracts [path:start-end] references', () => {
    const cites = parseCitations('See [src/a.ts:10-20] and [b.ts:1-2].');
    expect(cites).toHaveLength(2);
    expect(cites[0]).toMatchObject({ path: 'src/a.ts', startLine: 10, endLine: 20 });
    expect(cites[1]).toMatchObject({ path: 'b.ts', startLine: 1, endLine: 2 });
  });
});

describe('validateCitations', () => {
  const context = [{ filePath: 'src/a.ts', startLine: 5, endLine: 25 }];

  it('accepts a citation within a retrieved chunk', () => {
    const { valid, invalid } = validateCitations(parseCitations('[src/a.ts:10-20]'), context);
    expect(valid).toHaveLength(1);
    expect(invalid).toHaveLength(0);
  });

  it('rejects unknown paths, out-of-range lines, and inverted ranges', () => {
    const res = validateCitations(
      parseCitations('[other.ts:1-2] [src/a.ts:1-100] [src/a.ts:20-10]'),
      context,
    );
    expect(res.valid).toHaveLength(0);
    expect(res.invalid).toHaveLength(3);
  });
});
