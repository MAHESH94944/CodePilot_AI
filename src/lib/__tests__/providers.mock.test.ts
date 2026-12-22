import { describe, expect, it } from 'vitest';
import { MockCompletionProvider, MockEmbeddingProvider } from '../providers/mock';

describe('MockEmbeddingProvider', () => {
  it('produces deterministic unit-norm vectors of the configured dimension', async () => {
    const p = new MockEmbeddingProvider('mock', 1536);
    const [v1] = await p.embed(['hello']);
    const [v2] = await p.embed(['hello']);
    expect(v1).toHaveLength(1536);
    expect(v1).toEqual(v2); // deterministic
    const norm = Math.sqrt(v1.reduce((s, x) => s + x * x, 0));
    expect(norm).toBeCloseTo(1, 5);
  });

  it('gives different vectors for different inputs', async () => {
    const p = new MockEmbeddingProvider();
    const [a] = await p.embed(['a']);
    const [b] = await p.embed(['b']);
    expect(a).not.toEqual(b);
  });
});

describe('MockCompletionProvider', () => {
  it('returns a deterministic answer string', async () => {
    const p = new MockCompletionProvider();
    const out = await p.complete([{ role: 'user', content: 'anything' }]);
    expect(out).toContain('MOCK ANSWER');
  });
});
