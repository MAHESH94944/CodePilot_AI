import { completionProvider, embeddingProvider } from './providers';
import type { ChatMessage } from './providers/types';

// Thin facade over the selected providers. Existing call sites keep working;
// new code can use completeMessages for multi-message prompts.

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!texts.length) return [];
  return embeddingProvider().embed(texts);
}

export async function completeMessages(messages: ChatMessage[]): Promise<string> {
  return completionProvider().complete(messages);
}

export async function complete(system: string, user: string): Promise<string> {
  return completeMessages([
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]);
}
