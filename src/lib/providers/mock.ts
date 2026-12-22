import { createHash } from 'node:crypto';
import type { ChatMessage, CompletionProvider, EmbeddingProvider } from './types';

// Deterministic, offline providers for unit/integration tests and a local
// development mode that needs no API key. Never used when AI_PROVIDER !== 'mock'.

export class MockEmbeddingProvider implements EmbeddingProvider {
  constructor(
    public readonly model = 'mock-embedding',
    public readonly dimensions = 1536,
  ) {}

  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((t) => this.vector(t));
  }

  /** Stable unit-norm vector derived from the text hash. Same text → same vector. */
  private vector(text: string): number[] {
    const digest = createHash('sha256').update(text).digest();
    const v = new Array<number>(this.dimensions);
    for (let i = 0; i < this.dimensions; i++) {
      v[i] = (digest[i % digest.length] / 255) * 2 - 1; // map byte → [-1, 1]
    }
    const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
    return v.map((x) => x / norm);
  }
}

export class MockCompletionProvider implements CompletionProvider {
  constructor(public readonly model = 'mock-completion') {}

  async complete(messages: ChatMessage[]): Promise<string> {
    const user = messages.find((m) => m.role === 'user')?.content ?? '';
    // Echo the first evidence citation if present, so citation-validation tests
    // have a deterministic, well-formed citation to check.
    const cite = user.match(/\[(\d+)\]\s+([^\s:]+):(\d+)-(\d+)/);
    const citation = cite ? ` [${cite[2]}:${cite[3]}-${cite[4]}]` : '';
    return `MOCK ANSWER based only on the supplied evidence.${citation}`;
  }
}
