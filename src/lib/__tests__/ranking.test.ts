import { describe, expect, it } from 'vitest';
import { dedupeByKey, reciprocalRankFusion } from '../ranking';

const id = (x: string) => x;

describe('reciprocalRankFusion', () => {
  it('ranks an item appearing high in both lists first', () => {
    const a = ['a', 'b', 'c'];
    const b = ['b', 'c', 'd'];
    const fused = reciprocalRankFusion([a, b], id);
    expect(fused[0]).toBe('b'); // top of B, second in A → highest fused score
    expect(new Set(fused)).toEqual(new Set(['a', 'b', 'c', 'd']));
  });

  it('is stable for a single list (preserves order)', () => {
    expect(reciprocalRankFusion([['x', 'y', 'z']], id)).toEqual(['x', 'y', 'z']);
  });
});

describe('dedupeByKey', () => {
  it('keeps the first occurrence per key', () => {
    const items = [{ k: '1' }, { k: '1' }, { k: '2' }];
    expect(dedupeByKey(items, (i) => i.k)).toEqual([{ k: '1' }, { k: '2' }]);
  });
});
