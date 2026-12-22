import { describe, expect, it } from 'vitest';
import { parseRepo } from '../github';

describe('parseRepo', () => {
  it('parses owner/name', () => {
    expect(parseRepo('vercel/next.js')).toEqual({ owner: 'vercel', name: 'next.js' });
  });
  it('trims surrounding whitespace', () => {
    expect(parseRepo('  owner/name  ')).toEqual({ owner: 'owner', name: 'name' });
  });
  it('rejects malformed input', () => {
    expect(() => parseRepo('not-a-repo')).toThrow(/owner\/name/);
    expect(() => parseRepo('a/b/c')).toThrow();
    expect(() => parseRepo('')).toThrow();
  });
});
