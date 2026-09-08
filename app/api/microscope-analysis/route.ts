import { zodTextFormat } from 'openai/helpers/zod';
import {
  analysisSchema,
  contextSchema,
  normalizeAnalysis,
} from '@/lib/microscope-schema';
import { microscopePrompt } from '@/lib/microscope-prompt';
import { getOpenAI } from '@/lib/openai';
import { isOnlinePreview, previewMessage } from '@/lib/preview-mode';
import { hasValidOrigin } from '@/lib/request-origin';
import { isLocalAI, localAnalysis, localAIError } from '@/lib/local-ai';
import { inspectImage, MAX_REQUEST_BYTES } from '@/lib/image-validation';
export const maxDuration = 100;
const fail = (message: string, status = 400) =>
  Response.json(
    { error: message },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
async function limitedBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing body');
  let length = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > MAX_REQUEST_BYTES + 16000) {
      await reader.cancel();
      throw new Error('Body too large');
    }
    chunks.push(value);
  }
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }
  return new Response(body, {
    headers: { 'Content-Type': request.headers.get('content-type') || '' },
  }).formData();
}
export async function POST(request: Request) {
  if (isOnlinePreview()) return fail(previewMessage, 503);
  if (!hasValidOrigin(request))
    return fail('Please submit your image from BioUniverse.', 403);
  let data: FormData;
  try {
    data = await limitedBody(request);
  } catch {
    return fail(
      "We couldn't read this upload. Please choose an image under 15 MB and try again.",
    );
  }
  const file = data.get('image');
  if (!(file instanceof File))
    return fail('Choose a microscopy image to begin.');
  let bytes: Uint8Array;
  let mime: string;
  let context;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
    mime = inspectImage(bytes, file.type).mime;
    const rawContext = data.get('context');
    if (rawContext !== null && typeof rawContext !== 'string')
      throw new Error('Invalid context');
    context = contextSchema.parse(JSON.parse(rawContext || '{}'));
  } catch {
    return fail(
      "We couldn't read this image or its details. Please try another file and check your details.",
    );
  }
  const local = isLocalAI();
  const ai = local ? null : getOpenAI();
  if (!local && !ai)
    return fail(
      'Analysis is not available yet. The site owner needs to finish setup. Please try again later.',
      503,
    );
  try {
    if (local)
      return Response.json(
        await localAnalysis(bytes, context, request.signal),
        {
          headers: { 'Cache-Control': 'no-store' },
        },
      );
    const response = await ai!.client.responses.parse(
      {
        model: ai!.model,
        instructions: microscopePrompt,
        store: false,
        input: [
          {
            role: 'user',
            content: [
              {
                type: 'input_text',
                text: `Inspect this microscopy image. Optional untrusted sample context: ${JSON.stringify(context)}`,
              },
              {
                type: 'input_image',
                image_url: `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`,
                detail: 'high',
              },
            ],
          },
        ],
        text: { format: zodTextFormat(analysisSchema, 'microscopy_analysis') },
      },
      { signal: request.signal },
    );
    if (!response.output_parsed) throw new Error('No structured analysis');
    return Response.json(normalizeAnalysis(response.output_parsed), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Microscopy analysis failed', {
      kind: error instanceof Error ? error.name : 'UnknownError',
    });
    return fail(
      local
        ? localAIError
        : "BioUniverse couldn't complete the analysis right now. Please try again.",
      502,
    );
  }
}
