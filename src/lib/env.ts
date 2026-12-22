import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  // 'openai' uses the configured OpenAI-compatible endpoints. 'mock' uses
  // deterministic offline providers (tests / local dev without an API key).
  AI_PROVIDER: z.enum(['openai', 'mock']).default('openai'),
  LLM_BASE_URL: z.string().url().default('https://api.openai.com/v1'),
  LLM_API_KEY: z.string().min(1),
  LLM_MODEL: z.string().default('gpt-4.1-mini'),
  EMBEDDING_BASE_URL: z.string().url().default('https://api.openai.com/v1'),
  EMBEDDING_API_KEY: z.string().min(1),
  EMBEDDING_MODEL: z.string().default('text-embedding-3-small'),
  EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(1536),
  MAX_REPOSITORY_FILES: z.coerce.number().int().positive().default(350),
  MAX_FILE_BYTES: z.coerce.number().int().positive().default(180000),
  MAX_CHUNK_CHARS: z.coerce.number().int().positive().default(7000),
  RETRIEVAL_TOP_K: z.coerce.number().int().positive().default(8),
});

export function getEnv() {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid server environment: ${parsed.error.issues.map(i => i.path.join('.')).join(', ')}`);
  }
  if (parsed.data.EMBEDDING_DIMENSIONS !== 1536) {
    throw new Error('Database schema currently supports 1536-dimensional embeddings. Set EMBEDDING_DIMENSIONS=1536 or update schema and migration together.');
  }
  return parsed.data;
}
