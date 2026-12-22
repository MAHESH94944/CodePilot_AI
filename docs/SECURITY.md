# Security baseline

## Current safeguards
- API keys are read only on the server.
- SQL is parameterized.
- Request bodies are validated with Zod.
- Repository indexing has file count and file-size bounds.
- Binary and common generated files are filtered.
- Retrieved source is explicitly marked as untrusted in the Q&A prompt.
- The application does not execute repository code.

## Before public deployment
This starter is not safe for multi-user public deployment. Implement authentication, tenant isolation, rate limiting, encrypted credential storage, audit logs, CSRF protections, safe Markdown rendering, data retention controls, and provider cost limits.

Never:
- commit `.env.local`;
- use a broad-scope GitHub token;
- pass secrets into prompts;
- execute repository code on the application host;
- trust model-generated tool arguments without schema validation;
- log raw source code or credentials.

## Dependency security

### Scope and limits of this section
This records **dependency vulnerability scanning** (`npm audit`) only. A clean
`npm audit` means no *known advisories* in the installed dependency tree at the
time of the scan. **It is not an application security audit** and does **not**
mean the application is production-secure. Application-level risks — authentication,
tenant isolation, authorization, rate limiting, encrypted credential storage,
audit logging, CSRF, Markdown/XSS hardening, SSRF, prompt injection, data
retention, and cost controls — are tracked separately in this file and in
`docs/IMPLEMENTATION_PLAN.md` (notably Phase 2 and Phase 8, which are not done).
Advisory databases also change over time, so re-run `npm audit` regularly.

### Remediation completed — 2026-12-22
A dependency-security remediation pass was completed and verified locally
(Windows; Node 24.16.0, npm 11.13.0).

Changes made (dependencies/config only; see IMPLEMENTATION_PLAN for the file list):
- **vitest** → patched 4.1 line (`^4.1.12`). vitest 4 drops the `tinypool`
  dependency (clearing the critical prototype-pollution advisory) and pulls
  `vite 8` (esbuild ≥ 0.25) and `@vitest/mocker 4.1.12`.
- **zod** → patched `^4.6.6` (GHSA-mrhx-c7xc-m3w5 is only fixed in the zod 4 line).
- **openai** → `^6.0.0`, whose optional `zod` peer is `^3.25 || ^4.0`, so it
  shares the single patched root zod rather than a vulnerable copy.
- **env validation** migrated to zod-4 APIs (`z.string().url()` → `z.url()`).
- **eslint** flat config loaded via `FlatCompat` (Next 15 / ESLint 9).
- **PostCSS override** (`^8.5.23`) retained to force the patched postcss in the tree.
- `package-lock.json` regenerated via `npm install` (lockfile preserved, not deleted).

Verified resolved versions (`npm ls`):
| Package | Version |
|---|---|
| vitest | 4.1.12 |
| vite | 8.4.5 |
| @vitest/mocker | 4.1.12 |
| zod | 4.6.7 |
| openai | 6.49.0 |
| tinypool | not present (dropped by vitest 4) |
| vite-node | not present |

Audit results at completion:
- `npm audit` → **found 0 vulnerabilities**
- `npm audit --omit=dev` → **found 0 vulnerabilities** (no production-dependency advisories)

Quality gates at completion: `lint` clean · `typecheck` pass · `test` 28/28 (8 files) ·
`build` successful.

### Non-blocking cleanup items (not security failures)
- `next lint` prints a deprecation notice (removed in Next 16); lint still passes.
  Migrate to the ESLint CLI when moving to Next 16.
- Vitest warns that `vitest.config.ts` uses ESM syntax while loaded as CommonJS;
  all tests pass. Optional fix: rename to `vitest.config.mts`.
- `eslint@9.39.5` prints an unsupported-version notice; `npm audit` reports no
  advisory for it. Bump at a convenient time.