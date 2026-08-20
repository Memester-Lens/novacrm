import { NextResponse } from "next/server";
import { getOpenAI } from "@/lib/openai";
import { ANALYZE_SYSTEM_PROMPT, CHARACTER_SHEET_SCHEMA } from "@/lib/prompts";
import type { CharacterSheet } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const image = form.get("image");
  if (!(image instanceof Blob) || image.size === 0) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (image.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }

  const buffer = Buffer.from(await image.arrayBuffer());
  const mime = image.type || "image/jpeg";
  const dataUrl = `data:${mime};base64,${buffer.toString("base64")}`;

  try {
    const completion = await getOpenAI().chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: ANALYZE_SYSTEM_PROMPT },
        {
          role: "user",
          content: [{ type: "image_url", image_url: { url: dataUrl } }],
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: CHARACTER_SHEET_SCHEMA as unknown as {
          name: string;
          schema: Record<string, unknown>;
          strict: boolean;
        },
      },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("empty completion");
    const characterSheet: CharacterSheet = JSON.parse(content);
    return NextResponse.json({ characterSheet });
  } catch (err) {
    console.log("analyze failed", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "analyze_failed" }, { status: 502 });
  }
}
