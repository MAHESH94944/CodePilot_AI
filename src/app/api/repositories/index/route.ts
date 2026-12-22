import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getEnv } from '@/lib/env';
import { fetchTextFile, inspectRepo, parseRepo } from '@/lib/github';
import { chunkFile, isLikelyTextCode, type CodeChunk } from '@/lib/chunk';
import { detectSecrets, isSecretPath } from '@/lib/secrets';
import { storeChunks } from '@/lib/repository';
import { handleRouteError, newRequestId } from '@/lib/errors';

export const runtime = 'nodejs';
export const maxDuration = 300;

const schema = z.object({ token: z.string().min(10), repository: z.string().min(3) });

export async function POST(req: Request) {
  const requestId = newRequestId();
  try {
    const input = schema.parse(await req.json());
    const { owner, name } = parseRepo(input.repository);
    const { repo, tree } = await inspectRepo(input.token, owner, name);
    const env = getEnv();

    const candidates = tree
      .filter(
        (x) =>
          x.type === 'blob' &&
          isLikelyTextCode(x.path) &&
          !isSecretPath(x.path) && // never index credential-like files
          (x.size ?? 0) <= env.MAX_FILE_BYTES,
      )
      .slice(0, env.MAX_REPOSITORY_FILES);

    const chunks: CodeChunk[] = [];
    const skipped: { path: string; reason: string }[] = [];
    let filesIndexed = 0;

    for (const file of candidates) {
      try {
        const source = await fetchTextFile(input.token, owner, name, file.path);
        if (source.includes('\0')) {
          skipped.push({ path: file.path, reason: 'binary' });
          continue;
        }
        const secrets = detectSecrets(source);
        if (secrets.length) {
          skipped.push({ path: file.path, reason: `contains secrets (${secrets.join(', ')})` });
          continue;
        }
        chunks.push(...chunkFile(file.path, source, env.MAX_CHUNK_CHARS));
        filesIndexed++;
      } catch {
        // A single inaccessible or deleted file should not fail the whole job.
        skipped.push({ path: file.path, reason: 'fetch failed' });
      }
    }

    const result = await storeChunks(owner, name, repo.default_branch, chunks);
    return NextResponse.json({ repository: `${owner}/${name}`, filesIndexed, skipped, requestId, ...result });
  } catch (e) {
    return handleRouteError(e, requestId);
  }
}
