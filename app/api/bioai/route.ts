import { getOpenAI } from '@/lib/openai';
import { isOnlinePreview, previewMessage } from '@/lib/preview-mode';
import { hasValidOrigin } from '@/lib/request-origin';
import { isLocalAI, localChat, localAIError } from '@/lib/local-ai';
import { chatRequestSchema, bioaiPrompt, createChatStream } from '@/lib/bioai';
export const maxDuration = 100;
const fail = (error: string, status: number) =>
  Response.json(
    { error },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
export async function POST(request: Request) {
  if (isOnlinePreview()) return fail(previewMessage, 503);
  if (!hasValidOrigin(request))
    return fail('Please send your question from BioUniverse.', 403);
  let input;
  try {
    if (!request.headers.get('content-type')?.includes('application/json'))
      return fail('Please send a text question.', 400);
    const reader = request.body?.getReader();
    if (!reader) return fail('Write a biology question to begin.', 400);
    const decoder = new TextDecoder();
    let body = '';
    let bytes = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.length;
      if (bytes > 100000) {
        await reader.cancel();
        return fail(
          'This conversation is too long. Please start a new chat.',
          413,
        );
      }
      body += decoder.decode(chunk.value, { stream: true });
    }
    body += decoder.decode();
    input = chatRequestSchema.parse(JSON.parse(body));
  } catch {
    return fail(
      'Please enter a question under 4,000 characters, or start a new chat.',
      400,
    );
  }
  const local = isLocalAI();
  const ai = local ? null : getOpenAI();
  if (!local && !ai)
    return fail(
      'BioAI is not connected yet. The site owner needs to finish setup before you can chat.',
      503,
    );
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), local ? 300000 : 85000);
  const onAbort = () => abort.abort();
  request.signal.addEventListener('abort', onAbort, { once: true });
  const cleanup = () => {
    clearTimeout(timeout);
    request.signal.removeEventListener('abort', onAbort);
    abort.abort();
  };
  try {
    const stream = local
      ? await localChat(input.messages, abort.signal)
      : await ai!.client.responses.create(
          {
            model: ai!.model,
            instructions: bioaiPrompt,
            input: input.messages,
            stream: true,
            store: false,
            max_output_tokens: 2400,
          },
          { signal: abort.signal },
        );
    return new Response(createChatStream(stream, cleanup), {
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-store, no-transform',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    cleanup();
    console.error('BioAI request failed', {
      kind: error instanceof Error ? error.name : 'UnknownError',
    });
    return fail(
      local
        ? localAIError
        : 'BioAI couldn’t connect right now. Please try again in a moment.',
      502,
    );
  }
}
