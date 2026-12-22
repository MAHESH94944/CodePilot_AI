import OpenAI from 'openai';
import type { ChatMessage, CompletionProvider, EmbeddingProvider } from './types';

// OpenAI-compatible provider adapter. Works with OpenAI and any compatible
// gateway via LLM_BASE_URL / EMBEDDING_BASE_URL. All calls are server-side only.

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  private client: OpenAI;
  constructor(
    apiKey: string,
    baseURL: string,
    public readonly model: string,
    public readonly dimensions: number,
  ) {
    this.client = new OpenAI({ apiKey, baseURL });
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (!texts.length) return [];
    const response = await this.client.embeddings.create({
      model: this.model,
      input: texts,
      dimensions: this.dimensions,
    });
    return response.data
      .sort((a, b) => a.index - b.index)
      .map((x) => x.embedding as number[]);
  }
}

export class OpenAICompletionProvider implements CompletionProvider {
  private client: OpenAI;
  constructor(
    apiKey: string,
    baseURL: string,
    public readonly model: string,
    private readonly temperature = 0.2,
  ) {
    this.client = new OpenAI({ apiKey, baseURL });
  }

  async complete(messages: ChatMessage[]): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      temperature: this.temperature,
      messages,
    });
    return response.choices[0]?.message?.content ?? 'The model returned an empty response.';
  }
}
