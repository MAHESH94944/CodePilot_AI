# CodePilot AI

An AI-powered software engineering workspace that connects to GitHub repositories, indexes source code, answers codebase questions with retrieval-augmented generation (RAG), and provides code-review and test-generation workflows.

> This repository is a runnable starter foundation, not a claim that every advanced capability is production-ready. The master specification in `docs/CLAUDE_MASTER_PROMPT.md` tells Claude how to complete the product in verified phases.

## Product direction

- Repository connection using a GitHub personal access token (MVP; OAuth can be added later).
- Repository tree browsing and source-file ingestion.
- Chunking and embedding source code.
- Semantic retrieval over indexed code.
- Codebase Q&A with citations to file paths and line ranges.
- AI code review and unit-test generation.
- Background indexing, observability, security controls, and deployment hardening in later phases.

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS
- PostgreSQL + pgvector
- OpenAI-compatible LLM and embedding APIs (OpenAI by default; compatible gateways can be configured)
- Zod validation

## Requirements

- Node.js 20.11+
- npm 10+
- Docker Desktop (for PostgreSQL)
- An LLM API key
- A GitHub personal access token with read-only repository access for private repositories

## Quick start

1. Copy `.env.example` to `.env.local`.
2. Start PostgreSQL:

   ```bash
   docker compose up -d db
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Apply the database schema:

   ```bash
   npm run db:init
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

6. Open http://localhost:3000.

The app's settings panel accepts a GitHub token and repository in `owner/name` format. For private repositories, use a fine-grained token scoped only to the selected repository with Contents: Read-only and Metadata: Read-only.

## Environment

See `.env.example`. Never commit `.env.local`, tokens, private source code, or generated secrets.

## Current MVP endpoints

- `GET /api/health` — application and database health.
- `POST /api/repositories/inspect` — fetch repository metadata and file tree.
- `POST /api/repositories/index` — fetch text files, chunk them, embed them, and store vectors.
- `POST /api/ask` — retrieve relevant chunks and answer with file citations.
- `POST /api/review` — review a supplied diff or code excerpt.
- `POST /api/tests/generate` — generate tests for supplied code.

## Security notes

- GitHub tokens are submitted per request in this MVP and are not persisted.
- Do not expose provider keys in client-side code.
- The MVP does not execute generated code. Do not add execution without an isolated sandbox.
- Treat repository contents as untrusted data. Prompt injection can be embedded in comments, markdown, test fixtures, or source files.
- Use private repositories only when you are authorized to process their contents.
- Before public deployment, add user authentication, tenant isolation, rate limits, audit logging, abuse controls, and a secrets-management solution.

## Scripts

- `npm run dev` — local development.
- `npm run build` — production build.
- `npm run start` — production server.
- `npm run lint` — ESLint.
- `npm run typecheck` — TypeScript check.
- `npm run db:init` — initialize pgvector and tables.

## Suggested build order

Read `docs/CLAUDE_MASTER_PROMPT.md` and ask Claude Code to execute Phase 0 through Phase 7 in order. Do not ask it to skip validation gates.
