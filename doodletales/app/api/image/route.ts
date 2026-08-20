import { NextResponse } from "next/server";
import { toFile } from "openai";
import { getOpenAI } from "@/lib/openai";
import { imagePrompt } from "@/lib/prompts";
import type { CharacterSheet } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const RETRY_DELAY_MS = 2000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const image = form.get("image");
  const scene = form.get("scene");
  const sheetRaw = form.get("characterSheet");
  const kind = form.get("kind");

  if (
    !(image instanceof Blob) ||
    image.size === 0 ||
    typeof scene !== "string" ||
    scene.length === 0 ||
    typeof sheetRaw !== "string" ||
    (kind !== "cover" && kind !== "page")
  ) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (image.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }

  let sheet: CharacterSheet;
  try {
    sheet = JSON.parse(sheetRaw);
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const buffer = Buffer.from(await image.arrayBuffer());
  const prompt = imagePrompt(sheet, scene, kind);

  const attempt = async () => {
    const result = await getOpenAI().images.edit({
      model: "gpt-image-1",
      // The child's drawing as reference input — the mechanism for character fidelity.
      image: await toFile(buffer, "drawing.jpg", { type: "image/jpeg" }),
      prompt,
      size: "1024x1536",
      quality: "medium",
      n: 1,
    });
    const b64 = result.data?.[0]?.b64_json;
    if (!b64) throw new Error("no image data");
    return b64;
  };

  try {
    const b64 = await attempt();
    return NextResponse.json({ b64 });
  } catch (firstErr) {
    console.log(
      "image attempt 1 failed",
      firstErr instanceof Error ? firstErr.message : firstErr
    );
    await sleep(RETRY_DELAY_MS);
    try {
      const b64 = await attempt();
      return NextResponse.json({ b64 });
    } catch (secondErr) {
      console.log(
        "image attempt 2 failed",
        secondErr instanceof Error ? secondErr.message : secondErr
      );
      return NextResponse.json({ error: "image_failed" }, { status: 502 });
    }
  }
}
