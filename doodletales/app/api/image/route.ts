import { NextResponse } from "next/server";
import { toFile } from "openai";
import type OpenAI from "openai";
import { getOpenAI } from "@/lib/openai";
import { imagePrompt } from "@/lib/prompts";
import type { CharacterSheet } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const RETRY_DELAY_MS = 2000;

/**
 * Image model settings are environment-overridable so they can be changed from
 * the hosting dashboard without a redeploy — useful for comparing character
 * fidelity between models on real drawings.
 */
const IMAGE_MODEL = process.env.IMAGE_MODEL || "gpt-image-2";
const IMAGE_SIZE = process.env.IMAGE_SIZE || "1024x1536";
const IMAGE_QUALITY = process.env.IMAGE_QUALITY || "medium";

/**
 * gpt-image-2 processes every reference image at high fidelity automatically and
 * rejects input_fidelity. gpt-image-1.x accepts it, and for this app it matters —
 * high fidelity is what keeps the child's character recognizable.
 */
const acceptsInputFidelity = !IMAGE_MODEL.startsWith("gpt-image-2");

/**
 * Conservative retry parameters: a documented portrait preset and no quality
 * enum, so a size or quality value the model rejects still yields a page on the
 * second attempt instead of failing the whole illustration.
 */
const FALLBACK_SIZE = "1024x1792";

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

  const attempt = async (conservative: boolean) => {
    const params: Record<string, unknown> = {
      model: IMAGE_MODEL,
      // The child's drawing as reference input — the mechanism for character fidelity.
      image: await toFile(buffer, "drawing.jpg", { type: "image/jpeg" }),
      prompt,
      size: conservative ? FALLBACK_SIZE : IMAGE_SIZE,
      n: 1,
    };
    if (!conservative) {
      params.quality = IMAGE_QUALITY;
      if (acceptsInputFidelity) params.input_fidelity = "high";
    }

    const result = await getOpenAI().images.edit(
      params as unknown as OpenAI.Images.ImageEditParams
    );
    const b64 = result.data?.[0]?.b64_json;
    if (!b64) throw new Error("no image data");
    return b64;
  };

  try {
    const b64 = await attempt(false);
    return NextResponse.json({ b64 });
  } catch (firstErr) {
    console.log(
      "image attempt 1 failed",
      firstErr instanceof Error ? firstErr.message : firstErr
    );
    await sleep(RETRY_DELAY_MS);
    try {
      const b64 = await attempt(true);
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
