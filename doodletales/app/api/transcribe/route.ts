import { NextResponse } from "next/server";
import { toFile } from "openai";
import { getOpenAI } from "@/lib/openai";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_AUDIO_BYTES = 15 * 1024 * 1024;

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }

  // Audio is processed in-memory and discarded — nothing is written to disk.
  const buffer = Buffer.from(await audio.arrayBuffer());
  const fileName = audio.type.includes("mp4") ? "story.mp4" : "story.webm";

  let result: { text: string; language?: string };
  try {
    try {
      result = (await getOpenAI().audio.transcriptions.create({
        file: await toFile(buffer, fileName),
        model: "gpt-4o-mini-transcribe",
      })) as { text: string; language?: string };
    } catch {
      result = (await getOpenAI().audio.transcriptions.create({
        file: await toFile(buffer, fileName),
        model: "whisper-1",
      })) as { text: string; language?: string };
    }
  } catch (err) {
    console.log("transcription failed", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "transcribe_failed" }, { status: 502 });
  }

  const transcript = (result.text ?? "").trim();
  const wordCount = transcript.split(/\s+/).filter(Boolean).length;
  if (wordCount < 5) {
    return NextResponse.json({ error: "too_short" }, { status: 422 });
  }

  try {
    const moderation = await getOpenAI().moderations.create({
      model: "omni-moderation-latest",
      input: transcript,
    });
    if (moderation.results?.[0]?.flagged) {
      return NextResponse.json({ error: "moderation" }, { status: 422 });
    }
  } catch (err) {
    console.log("moderation failed", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "transcribe_failed" }, { status: 502 });
  }

  const language =
    typeof result.language === "string" ? result.language : "";
  return NextResponse.json({ transcript, language });
}
