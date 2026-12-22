import { NextResponse } from 'next/server';
import { z } from 'zod';
import { completeMessages } from '@/lib/ai';
import { buildReviewMessages } from '@/lib/prompts';
import { handleRouteError, newRequestId } from '@/lib/errors';

export const runtime = 'nodejs';

const schema = z.object({ codeOrDiff: z.string().min(10).max(30000) });

export async function POST(req: Request) {
  const requestId = newRequestId();
  try {
    const { codeOrDiff } = schema.parse(await req.json());
    const review = await completeMessages(buildReviewMessages(codeOrDiff));
    return NextResponse.json({ review, requestId });
  } catch (e) {
    return handleRouteError(e, requestId);
  }
}
