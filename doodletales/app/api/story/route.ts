import { NextResponse } from "next/server";
import { getOpenAI } from "@/lib/openai";
import {
  DOODLETALE_SCHEMA,
  STORY_SYSTEM_PROMPT,
  storyUserMessage,
} from "@/lib/prompts";
import type { CharacterSheet, StoryModelOutput } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  let body: { transcript?: unknown; characterSheet?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const transcript = body.transcript;
  const characterSheet = body.characterSheet as CharacterSheet | undefined;
  if (
    typeof transcript !== "string" ||
    transcript.trim().length === 0 ||
    !characterSheet ||
    typeof characterSheet !== "object"
  ) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  try {
    const completion = await getOpenAI().chat.completions.create({
      model: "gpt-4o",
      temperature: 0.8,
      messages: [
        { role: "system", content: STORY_SYSTEM_PROMPT },
        { role: "user", content: storyUserMessage(transcript, characterSheet) },
      ],
      response_format: {
        type: "json_schema",
        json_schema: DOODLETALE_SCHEMA as unknown as {
          name: string;
          schema: Record<string, unknown>;
          strict: boolean;
        },
      },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("empty completion");
    const story: StoryModelOutput = JSON.parse(content);
    return NextResponse.json({ story });
  } catch (err) {
    console.log("story failed", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "story_failed" }, { status: 502 });
  }
}
