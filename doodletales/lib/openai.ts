import OpenAI from "openai";

// Single SDK instance shared by all API routes, created lazily on first use so
// `next build` succeeds without the key present. Server-side only —
// OPENAI_API_KEY is read from the environment and never reaches the client.
let client: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}
