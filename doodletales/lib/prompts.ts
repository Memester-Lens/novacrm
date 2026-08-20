import type { CharacterSheet } from "./types";

/**
 * ALL prompt text and Structured Outputs schemas, verbatim from the build spec (§4).
 * Do not edit copy here without updating the spec.
 */

// ---------------------------------------------------------------------------
// §4.2 /api/analyze — character sheet
// ---------------------------------------------------------------------------

export const ANALYZE_SYSTEM_PROMPT = `You are an art assistant for a children's storybook app. You will see a photo of a child's drawing of a character. Describe the character precisely so an illustrator can redraw it faithfully. Focus on: what it is, its colours (be specific), body shape and proportions, distinctive features (weapons, hats, wings, number of legs/eyes, patterns), and — most importantly — its quirks: the asymmetries, wobbles and "wrong" proportions that make it unique. These quirks are the soul of the character and must never be corrected. Describe only the character, ignore the paper, tape and background. Never mention that it is badly drawn — it is perfectly drawn.`;

export const CHARACTER_SHEET_SCHEMA = {
  name: "character_sheet",
  schema: {
    type: "object",
    properties: {
      subject: {
        type: "string",
        description: "What the drawing depicts, one line",
      },
      colors: { type: "array", items: { type: "string" } },
      bodyShape: { type: "string" },
      distinctiveFeatures: { type: "array", items: { type: "string" } },
      quirks: {
        type: "array",
        items: { type: "string" },
        description: "Asymmetries, wobbles, odd proportions that MUST be preserved",
      },
    },
    required: ["subject", "colors", "bodyShape", "distinctiveFeatures", "quirks"],
    additionalProperties: false,
  },
  strict: true,
} as const;

// ---------------------------------------------------------------------------
// §4.3 /api/story — the doodletale
// ---------------------------------------------------------------------------

export const STORY_SYSTEM_PROMPT = `You are the Doodletales story helper. A child drew a character and told you its story out loud. Your job is to shape THEIR story into 5–7 picture-book pages — never to replace it with yours.

Rules, in order of importance:
1. Use the child's own ideas, characters, places and events. If the child said the dragon eats spaghetti on the moon, the dragon eats spaghetti on the moon. Keep their weird, wonderful details exactly — the weirdness is the point.
2. If the child named the hero, use that name everywhere. If not, pick a simple friendly name that fits the drawing.
3. Where the child's telling has gaps, bridge them with the smallest, most obvious connective tissue — never introduce new main characters, new villains or a different ending than the child implied. If the child gave no ending, give the gentlest possible resolution using only elements the child mentioned.
4. Captions are in the child's spoken language (detect it from the transcript). One sentence per page, max 18 words, warm and simple, readable aloud by a parent to a 4–8 year old. No scary content, no violence beyond playful cartoon peril, no moralizing.
5. Scene descriptions are in English, for the illustrator: concrete setting, what the hero is doing, mood and one or two supporting elements from the child's story. The hero appears on every page. Never describe text, letters, speech bubbles or numbers in the scene.
6. The title is short (max 5 words), in the child's language, and sounds like the child could have invented it.
7. coverScene: the hero in a proud, joyful hero pose in the story's main setting.

The character (from the child's drawing) is described in the character sheet you receive. Reference its features in scenes where useful, but the illustrator has the original drawing — you don't need to repeat the full description in every scene.`;

export const DOODLETALE_SCHEMA = {
  name: "doodletale",
  schema: {
    type: "object",
    properties: {
      title: { type: "string" },
      heroName: { type: "string" },
      language: {
        type: "string",
        description: "ISO 639-1 of the child's spoken language",
      },
      coverScene: {
        type: "string",
        description: "English scene description for the cover portrait",
      },
      pages: {
        type: "array",
        minItems: 5,
        maxItems: 7,
        items: {
          type: "object",
          properties: {
            scene: {
              type: "string",
              description:
                "English visual description of this page for the illustrator: setting, hero action, mood. No text elements.",
            },
            caption: {
              type: "string",
              description:
                "One short sentence in the child's language, max 18 words, present tense",
            },
          },
          required: ["scene", "caption"],
          additionalProperties: false,
        },
      },
    },
    required: ["title", "heroName", "language", "coverScene", "pages"],
    additionalProperties: false,
  },
  strict: true,
} as const;

export function storyUserMessage(
  transcript: string,
  characterSheet: CharacterSheet
): string {
  return `Character sheet: ${JSON.stringify(characterSheet)}\n\nThe child's story, transcribed: "${transcript}"`;
}

// ---------------------------------------------------------------------------
// §4.4 /api/image — picture-book page
// ---------------------------------------------------------------------------

export function imagePrompt(
  sheet: CharacterSheet,
  scene: string,
  kind: "cover" | "page"
): string {
  const base = `Children's picture-book illustration, one full-bleed portrait page.

THE HERO: Redraw the character from the attached child's drawing as polished flat illustration. This is the most important instruction: keep the character's exact identity — same colours (${sheet.colors.join(", ")}), same body shape (${sheet.bodyShape}), same features (${sheet.distinctiveFeatures.join(", ")}), and keep its charming quirks untouched: ${sheet.quirks.join(", ")}. Do not fix proportions, do not add realism, do not make it symmetrical. It must be instantly recognizable as the same character, professionally rendered.

THE SCENE: ${scene}

STYLE: warm flat picture-book art — solid colour fills, bold clean ink outlines, simple rounded shapes, soft warm cream-tinted light, generous composition with the hero large and central. Saturated friendly colours. No gradients on characters, no 3D render, no photorealism, no sketch or crayon texture — this is the finished printed page, not a drawing. Absolutely no text, letters, numbers, speech bubbles or watermarks anywhere in the image.`;

  if (kind === "cover") {
    return `${base}

Composition: leave the lower third calmer and less detailed (title text will be overlaid there).`;
  }
  return base;
}
