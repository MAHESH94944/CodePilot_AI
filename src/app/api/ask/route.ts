import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getEnv } from '@/lib/env';
import { completeMessages } from '@/lib/ai';
import { parseRepo } from '@/lib/github';
import { retrieve } from '@/lib/repository';
import { buildAskMessages } from '@/lib/prompts';
import { parseCitations, validateCitations } from '@/lib/citations';
import { errorResponse, handleRouteError, newRequestId } from '@/lib/errors';

export const runtime = 'nodejs';

const schema = z.object({
  repository: z.string().min(3),
  question: z.string().min(5).max(5000),
});

export async function POST(req: Request) {
  const requestId = newRequestId();
  try {
    const input = schema.parse(await req.json());
    const { owner, name } = parseRepo(input.repository);
    const hits = await retrieve(owner, name, input.question, getEnv().RETRIEVAL_TOP_K);
    if (!hits.length) {
      return errorResponse(
        'NOT_FOUND',
        'No indexed chunks found. Connect and index this repository first.',
        requestId,
      );
    }

    const messages = buildAskMessages(`${owner}/${name}`, input.question, hits);
    const answer = await completeMessages(messages);

    // Validate every citation against retrieved context; never surface a citation
    // that points outside what was actually retrieved.
    const { valid, invalid } = validateCitations(parseCitations(answer), hits);

    return NextResponse.json({
      answer,
      requestId,
      citations: valid,
      invalidCitations: invalid, // surfaced so the UI can flag unsupported references
      sources: hits.map((h) => ({
        path: h.filePath,
        startLine: h.startLine,
        endLine: h.endLine,
        similarity: h.similarity,
      })),
    });
  } catch (e) {
    return handleRouteError(e, requestId);
  }
}
