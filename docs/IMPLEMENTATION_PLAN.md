# CodePilot AI — Implementation Plan

This plan is derived from a full read of the starter repository and the master
specification in `docs/CLAUDE_MASTER_PROMPT.md`. It records the Phase 0 audit,
the environment baseline, and the phased roadmap with dependencies, acceptance
criteria, and risks.

Status legend: ✅ done · 🟡 partial/in progress · ⬜ not started · 🔒 blocked (env/creds)

---

## Phase 0 — Repository audit and baseline

### What exists in the starter (audited)

| Area | File(s) | State |
|---|---|---|
| App shell / UI | `src/app/page.tsx` (111 lines), `layout.tsx`, `globals.css` | Single-page MVP UI, dark theme, hand-rolled CSS tokens |
| Env validation | `src/lib/env.ts` | Zod-validated server env; hard-fails if `EMBEDDING_DIMENSIONS != 1536` |
| DB pool | `src/lib/db.ts` | `pg` Pool, singleton on `globalThis` |
| Provider calls | `src/lib/ai.ts` | OpenAI-compatible embeddings + chat completion |
| Chunking | `src/lib/chunk.ts` | Line-based chunking w/ sha256 hash + text/binary allowlist |
| GitHub adapter | `src/lib/github.ts` | repo/tree/contents fetch, `owner/name` parse, truncation guard |
| Persistence/retrieval | `src/lib/repository.ts` | insert chunks (ON CONFLICT), vector-only cosine retrieval |
| API routes | `src/app/api/{health,repositories/inspect,repositories/index,ask,review,tests/generate}/route.ts` | Synchronous handlers, Zod input validation |
| DB schema | `db/schema.sql` | pgvector, `repositories` + `code_chunks` (1536-dim), ivfflat index |
| Infra | `docker-compose.yml` (pgvector/pg16), `scripts/init-db.mjs` | Local Postgres + schema init |
| Docs | `README.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY.md` | Accurate, honest about limitations |

### Strengths of the starter (preserve these)
- Clean module boundaries (UI → routes → lib adapters → DB). Matches spec §5.
- Prompt-injection-aware system prompts already present in `ask`/`review`/`tests`.
- Input validation with Zod on every route.
- Honest limitation notes in `ARCHITECTURE.md`.
- `.gitignore` correctly excludes `.env`, `.env.*` (keeps `.env.example`), `node_modules`, `.next`, `coverage`, logs. ✅ **verified**.
- No secrets committed; only `.env.example` with placeholders. ✅ **verified**.

### Gaps vs. specification (become the phase backlog)
1. **No tests of any kind** and no test runner in `package.json`. (spec §11)
2. **No authentication / tenancy** — repositories/chunks are global, no `workspace_id`. (spec Phase 2)
3. **No migrations framework** — single `schema.sql` applied by a script. (spec §6, rule 15)
4. **PAT passed per-request in the browser body**, not stored/encrypted; no GitHub App. (Phase 3)
5. **Synchronous indexing only** — no job queue, no progress states, no cancellation. (Phase 3)
6. **No index versioning / stale-chunk cleanup** — re-index relies on `ON CONFLICT DO NOTHING` (no deletion of removed files; no commit SHA / index-version columns). (Phase 3/4)
7. **Vector-only retrieval** — no lexical/BM25, no RRF hybrid, no dedup, no relevance threshold. (Phase 4)
8. **No citation validation** — model is asked to cite but citations aren't checked against retrieved context. (Phase 4)
9. **No secret-file exclusion** in ingestion (e.g. `.env`, private keys) beyond the extension allowlist. (Phase 3/10)
10. **Inconsistent error shape** — routes return `{error: string}`, spec requires `{error:{code,message,requestId}}`. (spec §7)
11. **No provider interface / mock** — `ai.ts` calls OpenAI directly, so nothing is testable offline. (spec §4 Phase 4, §11)
12. **No agent/workflow layer, no bug-investigator route, no usage/audit tables.** (Phase 5)
13. **No evaluation harness.** (Phase 7)
14. **No rate limiting, security headers, CSP, structured logging, CI, Dockerfile for the app.** (Phase 8)
15. **No markdown sanitization** on the client for rendered answers. (spec §10 XSS)

### Environment baseline — toolchain NOT runnable in the build sandbox 🔒

The following were **not executed** because this sandbox cannot reach the npm
registry (`registry.npmjs.org` is in `no_proxy`, so npm attempts a direct
connection, but external DNS resolution fails here; `npm install` fetches 0
packages). No `node_modules` could be created. **No fabricated results are
recorded.** Run these locally to establish the real baseline:

```bash
# from codepilot-ai/
npm install
npm run typecheck      # tsc --noEmit         → expect: pass on the starter
npm run lint           # next lint            → expect: pass (or minor warnings)
npm run build          # next build           → expect: success
npm run db:init        # requires docker compose up -d db first
curl localhost:3000/api/health   # after `npm run dev` → {"status":"ok",...} if DB up
```

Node/npm present in sandbox: **node v22.23.5, npm 10.9.9** (meets README's Node ≥ 20.11, npm ≥ 10).

### Phase 0 acceptance
- [x] Baseline status documented (audit above).
- [x] Blockers explicitly recorded (npm registry unreachable in sandbox).
- [x] No existing code silently discarded (plan preserves all starter modules).
- [x] `.gitignore` excludes `.env*`, build output, logs, coverage — verified.
- [x] Implementation plan created (this file).

---

## Phased roadmap

Dependencies are listed as `after:`. Acceptance criteria mirror the master spec.

### Phase 1 — Product foundation & UX  ⬜  (after: 0)
Expand the single `page.tsx` into an app shell: sidebar (Workspace, Repositories,
Code Chat, Reviews, Test Lab, Activity, Settings), repository selector, empty/
loading/error/retry states, accessible forms, toasts, responsive (375/768/1280),
dark tokens. Add client-side markdown rendering **with sanitization** for answers.
- **Acceptance:** all nav destinations exist & explain state; responsive; visible
  focus; no horizontal overflow; no fake data in real paths.
- **Risk:** scope creep in UI; mitigate by building states around the *existing*
  working endpoints first.

### Phase 2 — Identity, authorization, tenancy  ⬜  (after: 1, 6-DB)
Auth library (NextAuth/Auth.js compatible with Next 15) + dev-only local auth
that cannot run in production. Add `users`, `workspaces`, `workspace_members`;
add `workspace_id` to `repositories`, `code_chunks`, conversations, runs. Enforce
workspace ownership in **every** query. Encrypt stored credentials; httpOnly/
sameSite cookies; CSRF on mutations; account deletion + repo disconnect.
- **Acceptance:** cross-tenant access blocked (tests); prod cannot run insecure
  local auth; authz tests cover cross-tenant reads.
- **Risk:** retrofitting tenancy into existing tables → do via migration with a
  default/system workspace for pre-existing rows.

### Phase 3 — GitHub integration & ingestion hardening  🟡  (after: 2)
Keep PAT mode as dev/MVP; add GitHub App path. Add: secret-file exclusion
(`.env`, keys, cloud creds), `.codepilotignore`, size/count/byte/time limits
(partly present), paginated tree traversal (today truncation just errors),
background job with states (queued→fetching→parsing→embedding→storing→
completed/failed/cancelled), retry w/ backoff+jitter, cancellation, commit SHA +
file SHA + index version columns, **transactional/staged stale-chunk cleanup**
(delete old chunks only after a successful run).
- **Acceptance:** idempotent re-index; oversized/binary/secret files skipped with
  reasons; failed run keeps previous index; tests for pagination/truncation,
  rate limits, binary, empty repos.
- **Risk:** large-repo memory/time → bounded batches + queue.

### Phase 4 — Code intelligence & RAG (vertical-slice priority)  🟡 in progress  (after: 3)
Provider **interface** + OpenAI adapter + **mock adapter** (unblocks offline
tests). Store provider/model/dims with embeddings; validate dims vs schema.
Hybrid retrieval: vector + lexical, **RRF** fusion, dedup, context budget,
relevance threshold, per-chunk citations. **Validate citations** against
retrieved context before returning. Persist conversations/messages; reset/delete.
- **Acceptance:** eval set shows measurable recall/citation quality; no citation
  points outside retrieved context; injection fixtures don't override behavior;
  missing evidence → explicit uncertainty.
- **Risk:** hybrid ranking complexity → start with documented RRF over the two
  rankers, measure before adding symbol graph.

### Phase 5 — Agentic workflows  ⬜  (after: 4)
Typed state machine (small typed workflow engine). Workflows: explainer, **bug
investigator** (new route `/api/agents/bug-investigation`), reviewer, test
generator, security analyst. Allowlisted typed tools (searchRepository,
readIndexedFile, getRepositoryMetadata, getPullRequestDiff, proposePatch,
estimateTokensAndCost) each with schema+authz+timeout+limits+audit. Bounded
steps and token/cost budget. **No autonomous destructive actions.**
- **Acceptance:** bounded steps/budget; inspectable state; tool-permission unit
  tests; no auto commit/merge/deploy.

### Phase 6 — Safe patch/test execution (advanced)  ⬜  (after: 5) 🔒
Only if an isolated execution service exists. Ephemeral non-root container, no
host mounts/socket, network off, resource limits, strict cleanup, explicit
approval. Outcomes must distinguish not-run / blocked / timed-out / infra-error /
failed / passed. **Never label "not run" as passed.**
- **Acceptance:** sandbox security review; adversarial fs/network tests; no exec
  if health checks fail.

### Phase 7 — Evaluation & observability  ⬜  (after: 4)
Eval dataset (30+ Q&A, 20+ retrieval, 15+ review fixtures, injection fixtures,
test-gen fixtures). Metrics: recall@k, MRR, citation precision, faithfulness,
review precision, latency p50/p95, tokens/cost, index duration/failure. JSON
logs w/ request id, secret redaction, health/ready endpoints.
- **Acceptance:** reproducible eval command; report w/ metrics + limitations;
  regression checks in CI.

### Phase 8 — Production hardening & deployment  ⬜  (after: 2,3,4,7)
Rate limits (user/workspace/IP), request size limits, provider timeout + circuit
breaker, secure headers + CSP, audit events, retention/deletion, backup/restore
docs, migration rollback, CI (lint/typecheck/test/build/audit), app Dockerfile +
prod compose, cost guardrails.
- **Acceptance:** CI green; fresh-clone setup works from docs; no secrets in
  history; restore tested; security checklist complete.

---

## Execution order for a context/time-limited session (spec §15)
Prioritize the **vertical slice**: GitHub → bounded ingestion → embeddings →
vector retrieval → cited Q&A (already present) → harden with provider interface +
mock + **tests** (Phase 4 + §11) → citation validation → then review & test-gen
quality. Build tenancy (Phase 2) before any public deployment.

## Open decisions requiring the user (spec §15 triggers)
- **Auth provider choice** (NextAuth/Auth.js vs. other) and whether GitHub OAuth
  credentials will be available — affects Phase 2.
- **Encryption key management** for stored credentials (managed KMS vs. documented key).
- **Hosting target** (Vercel + managed Postgres vs. self-host compose) — affects Phase 8.
- Retrofitting `workspace_id` requires a **deliberate migration** (destructive-ish);
  needs sign-off before running against any existing data.

## Known limitations (carried honestly)
- Build sandbox cannot run the npm toolchain (registry unreachable); all
  typecheck/lint/build/test results must come from a local run.
- Starter retrieval is vector-only; schema fixed at 1536 dims.
- No tenancy yet — do not deploy publicly until Phase 2 lands.

---

## Session log

### Session 1 — Phase 0 complete; Phase 4 vertical-slice hardening started

**New modules**
- `src/lib/providers/{types,openai,mock,index}.ts` — provider interface, OpenAI
  adapter, deterministic **mock** adapter (offline tests / `AI_PROVIDER=mock`), factory.
- `src/lib/vectors.ts` — dimension validation + pgvector literal.
- `src/lib/secrets.ts` — secret-path + secret-content detection, redaction.
- `src/lib/ranking.ts` — Reciprocal Rank Fusion + dedupe.
- `src/lib/citations.ts` — parse + validate `[path:start-end]` against context.
- `src/lib/prompts.ts` — centralized, injection-resistant prompt assembly.
- `src/lib/errors.ts` — consistent `{error:{code,message,requestId}}` responses.

**Changed**
- `src/lib/ai.ts` — now a thin facade over the selected provider (same exports + `completeMessages`).
- `src/lib/env.ts` — added `AI_PROVIDER` (`openai` | `mock`).
- `src/lib/repository.ts` — **hybrid retrieval** (vector + lexical, RRF, dedupe), dim validation.
- `src/app/api/ask/route.ts` — prompt assembly + **citation validation** + new error shape.
- `src/app/api/repositories/index/route.ts` — **secret-file exclusion** (path + content) + skip reasons + error shape.
- `src/app/api/repositories/inspect/route.ts`, `review`, `tests/generate` — error shape, shared prompts, `executed:false` on tests.
- `src/app/page.tsx` — reads the new nested error shape.
- `package.json` — added `vitest`, `test`/`test:watch` scripts. `vitest.config.ts` added. `.env.example` documents `AI_PROVIDER`.

**Tests added** (pure, offline — no DB/API needed): `src/lib/__tests__/` covering
chunking + line mapping, secret detection, RRF + dedupe, citation validation,
vector dims, prompt-injection resistance, repo-name parsing, mock provider.

**NOT run in the build sandbox** (npm registry unreachable — see Phase 0): `npm install`,
`typecheck`, `lint`, `test`, `build`. No results are claimed. Verify locally:

```bash
npm install
npm run typecheck        # expect: pass
npm run lint             # expect: pass (or minor warnings)
npm run test             # expect: all unit tests pass (offline, no services)
npm run build            # expect: success
AI_PROVIDER=mock npm run dev   # run the app with no API key (mock answers)
```

If typecheck/lint/build/test report any failure, paste it back and it will be fixed
before moving to the next slice (hybrid-retrieval DB perf column, conversations
persistence, then Phase 2 auth/tenancy).

**Known caveat:** test files live under `src/**/__tests__`; if `next build` ever tries
to type-check them unfavorably, exclude `**/__tests__/**` from the Next build in
`tsconfig.json` (kept in `typecheck` via a separate include). Not expected, flagged for honesty.

### Session 2 — Dependency security remediation (completed & verified locally)

**Status:** ✅ Dependency-security remediation complete. ✅ Local baseline/quality
checks now pass (Phase 0's sandbox blocker was that *this build environment* had no
npm registry; the user verified locally on Windows, Node 24.16.0, npm 11.13.0).
Phase 4 remains 🟡 **in progress** (end-to-end RAG requirements not yet verified).
No later phase (2, 3, 6, 7, 8) is started or complete. Auth, tenancy, and
production deployment remain **not done**.

**Dependency changes (config/deps only — no application logic changed):**
- `vitest` `^2.1.9` → `^4.1.12` (drops `tinypool`; pulls `vite 8`, `@vitest/mocker 4.1.12`)
- `zod` `^3.25.0` → `^4.6.6` (resolved 4.6.7)
- `openai` `^5.0.0` → `^6.0.0` (resolved 6.49.0; optional zod peer `^3.25 || ^4.0`)
- `src/lib/env.ts` zod-4 API (`z.string().url()` → `z.url()` ×2)
- `eslint.config.mjs` FlatCompat loader; `src/lib/db.ts` dead eslint-disable removed
- `overrides.postcss` `^8.5.23` retained; `package-lock.json` regenerated via `npm install`

**Exact verified results (local):**
| Check | Result |
|---|---|
| `npm install` | completed; 0 vulnerabilities |
| `npm run lint` | ✔ no ESLint errors or warnings |
| `npm run typecheck` | pass |
| `npm run test` | 8 files, 28 tests passed |
| `npm run build` | Next.js production build successful (10 routes) |
| `npm audit` | found 0 vulnerabilities |
| `npm audit --omit=dev` | found 0 vulnerabilities |

Resolved versions (`npm ls`): vitest 4.1.12 · vite 8.4.5 · @vitest/mocker 4.1.12 ·
zod 4.6.7 · openai 6.49.0 · tinypool and vite-node not present.

**Scope note:** 0 `npm audit` findings = no known *dependency* advisories; it is
**not** an application security audit and does not make the app production-secure
(see `docs/SECURITY.md`). Application-security work (Phase 2 auth/tenancy, Phase 8
hardening) is still outstanding.

**Non-blocking cleanup items (not failures):** `next lint` deprecation notice;
`vitest.config.ts` ESM-as-CJS warning (optional rename to `.mts`); `eslint@9.39.5`
unsupported-version notice (no advisory). `git diff` reported "not a git repository"
only because the extracted folder isn't a git repo — this is **not** a failed update
and **no commit was created**.

**Phase 0 update:** baseline quality checks are now ✅ verified locally (previously
🔒 blocked in the build sandbox). Implementation plan kept in sync.