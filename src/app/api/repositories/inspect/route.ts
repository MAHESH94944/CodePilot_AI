import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getEnv } from '@/lib/env';
import { inspectRepo, parseRepo } from '@/lib/github';
import { isSecretPath } from '@/lib/secrets';
import { isLikelyTextCode } from '@/lib/chunk';
import { handleRouteError, newRequestId } from '@/lib/errors';

export const runtime = 'nodejs';

const schema = z.object({ token: z.string().min(10), repository: z.string().min(3) });

export async function POST(req: Request) {
  const requestId = newRequestId();
  try {
    const input = schema.parse(await req.json());
    const { owner, name } = parseRepo(input.repository);
    const { repo, tree } = await inspectRepo(input.token, owner, name);
    const files = tree.filter((x) => x.type === 'blob');
    const indexable = files.filter((f) => isLikelyTextCode(f.path) && !isSecretPath(f.path));
    return NextResponse.json({
      fullName: repo.full_name,
      description: repo.description,
      defaultBranch: repo.default_branch,
      fileCount: files.length,
      indexableCount: indexable.length,
      requestId,
      files: indexable.slice(0, getEnv().MAX_REPOSITORY_FILES).map((f) => ({ path: f.path, size: f.size ?? 0 })),
    });
  } catch (e) {
    return handleRouteError(e, requestId);
  }
}
