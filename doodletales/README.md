# Doodletales

A child draws a hero on paper, tells its story out loud, and the app turns that
into a full-screen, swipeable illustrated story — starring *their* character,
with *their* plot.

AI amplifies the child's imagination, it never replaces it: the story is built
from the child's own words, and the generated hero visibly *is* the child's
drawing (the image route uses OpenAI `images.edit` with the original photo as
the input image — same colours, same wobbly proportions, same quirks).

## Stack

- Next.js 14 (App Router) · TypeScript · React 18
- Tailwind CSS · Zustand · IndexedDB (`idb`) for the local story shelf
- OpenAI (server-side only): `gpt-4o-mini-transcribe` (fallback `whisper-1`),
  `gpt-4o` with Structured Outputs, `gpt-image-1` via `/v1/images/edits`,
  `omni-moderation-latest`

## Setup

```bash
npm install
cp .env.example .env.local   # then paste your real OpenAI API key
npm run dev
```

`OPENAI_API_KEY` is the only environment variable. All OpenAI calls go through
server API routes — the key never reaches the client. Audio and images are
processed in memory and never persisted server-side; stories are saved only on
the device, in IndexedDB.

Open http://localhost:3000 on a phone-sized viewport (the app is portrait
mobile-first; on desktop it renders as a centered 430 px column).

## How it works

The client orchestrates four API routes in sequence:

```
POST /api/transcribe   audio               → { transcript, language }
POST /api/analyze      drawing photo       → { characterSheet }
POST /api/story        transcript + sheet  → { story: title, heroName, pages[] }
POST /api/image        photo + scene       → { b64 }        (once per page, concurrency 2)
```

Images generate cover-first with concurrency 2; the player opens as soon as
the cover is ready while remaining pages keep painting in the background.
Captions and the title come back in whatever language the child spoke (Dutch,
French, English, …) — scene descriptions stay English for the illustrator.

`fixtures/sample-transcripts.json` contains dev-mode transcripts (typical,
no-ending, minimal, Dutch, French, too-short, mild-darkness) useful for
exercising `/api/story` and the failure paths by hand.

## Deployment (Vercel)

- Set the project **Root Directory** to this folder if it lives in a monorepo.
- Add `OPENAI_API_KEY` in Project → Settings → Environment Variables.
- All API routes run on the **Node runtime** and export
  `maxDuration = 120`. Image generation takes tens of seconds per page, so your
  Vercel plan must allow function durations of at least 120 s — check the
  Functions settings if a plan-level cap overrides the route value.

## Cost & latency (rough, verify current OpenAI pricing)

Per story (~1 cover + 6 pages, `gpt-image-1` medium quality at 1024×1536):
roughly **€0.45–0.60** of OpenAI usage, dominated by images — transcription,
analysis and story text are cents. Expect the cover in ~30–45 s and the full
story in ~1.5–3 minutes. These numbers are expectations, not guarantees —
verify against current OpenAI pricing; they are deliberately not shown
anywhere in the app.
