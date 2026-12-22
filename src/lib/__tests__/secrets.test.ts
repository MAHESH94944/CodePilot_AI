import { describe, expect, it } from 'vitest';
import { detectSecrets, isSecretPath, redactSecrets } from '../secrets';

describe('isSecretPath', () => {
  it('flags credential-like paths', () => {
    expect(isSecretPath('.env')).toBe(true);
    expect(isSecretPath('config/.env.production')).toBe(true);
    expect(isSecretPath('deploy/id_rsa')).toBe(true);
    expect(isSecretPath('certs/server.pem')).toBe(true);
    expect(isSecretPath('home/.aws/credentials')).toBe(true);
  });
  it('allows ordinary source files', () => {
    expect(isSecretPath('src/app.ts')).toBe(false);
    expect(isSecretPath('README.md')).toBe(false);
    expect(isSecretPath('environment.ts')).toBe(false);
  });
});

describe('detectSecrets', () => {
  it('detects private keys, cloud keys and assignments', () => {
    expect(detectSecrets('-----BEGIN RSA PRIVATE KEY-----')).toContain('private-key');
    expect(detectSecrets('AKIAABCDEFGHIJKLMNOP')).toContain('aws-access-key-id');
    expect(detectSecrets('api_key = "abcdef1234567890"')).toContain('generic-assignment');
  });
  it('returns nothing for ordinary code', () => {
    expect(detectSecrets('const total = a + b;')).toEqual([]);
  });
});

describe('redactSecrets', () => {
  it('masks secret-looking values', () => {
    const key = 'sk-' + 'a'.repeat(30);
    const redacted = redactSecrets(`const k = "${key}";`);
    expect(redacted).not.toContain(key);
    expect(redacted).toContain('[REDACTED]');
  });
});
