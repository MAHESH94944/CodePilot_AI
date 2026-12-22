import { describe, expect, it } from 'vitest';
import { chunkFile, isLikelyTextCode } from '../chunk';

describe('chunkFile', () => {
  it('returns a single chunk for a small file with correct line mapping', () => {
    const src = 'line1\nline2\nline3';
    const chunks = chunkFile('a.ts', src, 7000);
    expect(chunks).toHaveLength(1);
    expect(chunks[0].startLine).toBe(1);
    expect(chunks[0].endLine).toBe(3);
    expect(chunks[0].content).toBe(src);
    expect(chunks[0].contentHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('splits into contiguous chunks that cover every line', () => {
    const src = ['aaaa', 'aaaa', 'aaaa', 'aaaa', 'aaaa', 'aaaa'].join('\n');
    const chunks = chunkFile('a.ts', src, 10);
    expect(chunks.map((c) => [c.startLine, c.endLine])).toEqual([
      [1, 2],
      [3, 4],
      [5, 6],
    ]);
    // Rejoining chunk contents reproduces the file.
    expect(chunks.map((c) => c.content).join('\n')).toBe(src);
  });

  it('normalizes CRLF to LF', () => {
    const chunks = chunkFile('a.ts', 'a\r\nb', 7000);
    expect(chunks[0].content).toBe('a\nb');
  });

  it('produces a stable hash for identical content', () => {
    const a = chunkFile('a.ts', 'same', 7000)[0];
    const b = chunkFile('b.ts', 'same', 7000)[0];
    expect(a.contentHash).toBe(b.contentHash);
  });
});

describe('isLikelyTextCode', () => {
  it('accepts source files', () => {
    expect(isLikelyTextCode('src/app.ts')).toBe(true);
    expect(isLikelyTextCode('docs/readme.md')).toBe(true);
  });
  it('rejects binaries and vendored/build dirs', () => {
    expect(isLikelyTextCode('assets/logo.png')).toBe(false);
    expect(isLikelyTextCode('node_modules/pkg/index.js')).toBe(false);
    expect(isLikelyTextCode('dist/bundle.js')).toBe(false);
  });
});
