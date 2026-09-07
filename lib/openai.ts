import OpenAI from 'openai';
export function getOpenAI() {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  if (!apiKey || !model) return null;
  return {
    client: new OpenAI({ apiKey, timeout: 85000, maxRetries: 0 }),
    model,
  };
}
