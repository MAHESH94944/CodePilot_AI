import { createHash } from 'node:crypto';

export type CodeChunk = {
  filePath: string; startLine: number; endLine: number;
  content: string; contentHash: string;
};

export function chunkFile(filePath: string, source: string, maxChars = 7000): CodeChunk[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const chunks: CodeChunk[] = [];
  let buffer: string[] = [];
  let start = 1;
  let chars = 0;

  const flush = (endLine: number) => {
    if (!buffer.length) return;
    const content = buffer.join('\n');
    chunks.push({
      filePath, startLine: start, endLine,
      content,
      contentHash: createHash('sha256').update(content).digest('hex'),
    });
    buffer = []; chars = 0;
  };

  lines.forEach((line, index) => {
    if (buffer.length && chars + line.length + 1 > maxChars) flush(index);
    if (!buffer.length) start = index + 1;
    buffer.push(line);
    chars += line.length + 1;
  });
  flush(lines.length);
  return chunks;
}

export function isLikelyTextCode(path: string) {
  const blocked = /\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|mp[34]|woff2?|ttf|lockb?)$/i;
  const allowed = /\.(tsx?|jsx?|mjs|cjs|py|java|go|rs|rb|php|cs|cpp|h|sql|md|json|ya?ml|toml|sh|css|html|vue|svelte)$/i;
  return allowed.test(path) && !blocked.test(path) && !/(^|\/)(node_modules|vendor|\.git|dist|build|coverage)\//.test(path);
}
