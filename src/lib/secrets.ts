// Secret detection and redaction. Used to (a) exclude credential-like files from
// ingestion and (b) redact secret-looking strings before logging.

const SECRET_PATHS: RegExp[] = [
  /(^|\/)\.env(\.[a-z0-9_.-]+)?$/i,
  /\.pem$/i,
  /\.key$/i,
  /\.pfx$/i,
  /\.p12$/i,
  /\.(jks|keystore)$/i,
  /(^|\/)id_(rsa|dsa|ecdsa|ed25519)$/i,
  /(^|\/)\.aws\/credentials$/i,
  /(^|\/)\.ssh\//i,
  /(^|\/)\.npmrc$/i,
  /(^|\/)\.pypirc$/i,
  /(^|\/)\.netrc$/i,
  /(^|\/)credentials\.json$/i,
  /serviceaccount.*\.json$/i,
  /(^|\/)\.htpasswd$/i,
  /secrets?\.(ya?ml|json|txt|ini)$/i,
];

/** True if the file path itself indicates credentials and must not be indexed. */
export function isSecretPath(path: string): boolean {
  return SECRET_PATHS.some((re) => re.test(path));
}

type SecretPattern = { name: string; re: RegExp };

const SECRET_CONTENT: SecretPattern[] = [
  { name: 'private-key', re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/ },
  { name: 'aws-access-key-id', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'aws-secret-access-key', re: /\baws_secret_access_key\s*=\s*\S+/i },
  { name: 'github-token', re: /\bghp_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{22,}\b/ },
  { name: 'openai-key', re: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { name: 'slack-token', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: 'google-api-key', re: /\bAIza[0-9A-Za-z_\-]{35}\b/ },
  { name: 'generic-assignment', re: /\b(secret|password|passwd|api[_-]?key|access[_-]?token|token)\b\s*[:=]\s*["']?[A-Za-z0-9/_+\-]{12,}["']?/i },
];

/** Names of secret patterns found in content (empty if none). */
export function detectSecrets(content: string): string[] {
  const found = new Set<string>();
  for (const p of SECRET_CONTENT) if (p.re.test(content)) found.add(p.name);
  return [...found];
}

/** Replace secret-looking substrings with [REDACTED] (for safe logging). */
export function redactSecrets(text: string): string {
  let out = text;
  for (const p of SECRET_CONTENT) {
    const flags = p.re.flags.includes('g') ? p.re.flags : p.re.flags + 'g';
    out = out.replace(new RegExp(p.re.source, flags), '[REDACTED]');
  }
  return out;
}
