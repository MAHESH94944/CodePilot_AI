import { NextResponse } from 'next/server';
import { z } from 'zod';
import { completeMessages } from '@/lib/ai';
import { buildTestMessages } from '@/lib/prompts';
import { handleRouteError, newRequestId } from '@/lib/errors';

export const runtime = 'nodejs';

const schema = z.object({
  language: z.string().default('infer from code'),
  framework: z.string().default('infer from project'),
  code: z.string().min(10).max(20000),
});

export async function POST(req: Request) {
  const requestId = newRequestId();
  try {
    const input = schema.parse(await req.json());
    const tests = await completeMessages(buildTestMessages(input.language, input.framework, input.code));
    // Generated tests are never executed here; the UI labels them unexecuted.
    return NextResponse.json({ tests, executed: false, requestId });
  } catch (e) {
    return handleRouteError(e, requestId);
  }
}
