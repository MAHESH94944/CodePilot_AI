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
