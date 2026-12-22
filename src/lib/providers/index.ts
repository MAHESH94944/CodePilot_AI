import { getEnv } from '../env';
import type { CompletionProvider, EmbeddingProvider } from './types';
import { OpenAICompletionProvider, OpenAIEmbeddingProvider } from './openai';
import { MockCompletionProvider, MockEmbeddingProvider } from './mock';

export type { ChatMessage, CompletionProvider, EmbeddingProvider } from './types';

let embedding: EmbeddingProvider | undefined;
let completion: CompletionProvider | undefined;

export function embeddingProvider(): EmbeddingProvider {
  if (embedding) return embedding;
  const e = getEnv();
  embedding =
    e.AI_PROVIDER === 'mock'
      ? new MockEmbeddingProvider('mock-embedding', e.EMBEDDING_DIMENSIONS)
      : new OpenAIEmbeddingProvider(e.EMBEDDING_API_KEY, e.EMBEDDING_BASE_URL, e.EMBEDDING_MODEL, e.EMBEDDING_DIMENSIONS);
  return embedding;
}

export function completionProvider(): CompletionProvider {
  if (completion) return completion;
  const e = getEnv();
  completion =
    e.AI_PROVIDER === 'mock'
      ? new MockCompletionProvider()
      : new OpenAICompletionProvider(e.LLM_API_KEY, e.LLM_BASE_URL, e.LLM_MODEL);
  return completion;
}

/** Test helper: inject providers directly without touching env. */
export function __setProvidersForTest(e?: EmbeddingProvider, c?: CompletionProvider) {
  embedding = e;
  completion = c;
}
