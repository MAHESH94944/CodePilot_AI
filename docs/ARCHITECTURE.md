# Architecture

## Current starter architecture

The starter is a Next.js modular monolith:
- UI: `src/app/page.tsx`
- API routes: `src/app/api/**`
- Provider adapters: `src/lib/ai.ts`
- GitHub adapter: `src/lib/github.ts`
- Chunking: `src/lib/chunk.ts`
- Persistence/retrieval: `src/lib/repository.ts`
- PostgreSQL schema: `db/schema.sql`

## Data flow

1. User submits repository and GitHub read-only token.
2. Server validates request and fetches repository metadata/tree from GitHub.
3. Index route filters likely source files, fetches bounded contents, and chunks with line mappings.
4. Chunks are embedded in batches and stored in pgvector.
5. Ask route embeds the question, retrieves nearest chunks, and sends evidence to the LLM.
6. The model is instructed to cite retrieved file paths and line ranges.

## Important limitations

- Synchronous indexing is intended only for small repositories.
- Current retrieval is vector-only, not hybrid.
- Current starter does not provide user authentication or tenant isolation.
- PAT is supplied per request and not persisted.
- No sandbox or repository code execution exists.
- The vector schema is fixed to 1536 dimensions.
- GitHub recursive tree truncation is reported rather than automatically paginated.
- Advanced agent orchestration is specified but not yet implemented.
