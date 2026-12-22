// Provider interfaces isolate model-specific SDK behavior from the rest of the app.
// Any provider (OpenAI, a compatible gateway, or a deterministic mock for tests)
// implements these. Routes and services depend on the interface, never the SDK.

export type ChatRole = 'system' | 'user' | 'assistant';

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export interface EmbeddingProvider {
  /** Model identifier, stored alongside vectors so incompatible models are never mixed. */
  readonly model: string;
  /** Vector dimensionality this provider produces; validated against the DB schema. */
  readonly dimensions: number;
  /** Embed a batch of texts. Returns one vector per input, in input order. */
  embed(texts: string[]): Promise<number[][]>;
}

export interface CompletionProvider {
  readonly model: string;
  /** Produce a single completion from a message list. */
  complete(messages: ChatMessage[]): Promise<string>;
}
