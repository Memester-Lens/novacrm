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
  `gpt-4o` with Structured Outputs, `gpt-image-2` via `/v1/images/edits`,
  `omni-moderation-latest`

## Setup

```bash
npm install
cp .env.example .env.local   # then paste your real OpenAI API key
npm run dev
```

`OPENAI_API_KEY` is the only required environment variable. All OpenAI calls go
through server API routes — the key never reaches the client.

Three optional variables tune illustration without a code change, so you can
compare models on real drawings straight from your hosting dashboard:

| Variable | Default | Notes |
|---|---|---|
| `IMAGE_MODEL` | `gpt-image-2` | `gpt-image-1` / `gpt-image-1.5` also work |
| `IMAGE_SIZE` | `1024x1536` | Portrait, matches phone screens |
| `IMAGE_QUALITY` | `medium` | Cost/latency vs. detail |

`input_fidelity: "high"` is sent automatically for `gpt-image-1.x`, which is what
keeps the child's character recognizable on those models. `gpt-image-2` processes
every reference image at high fidelity already and rejects the parameter, so it is
omitted there. If a size or quality value is rejected, the route's retry falls back
to a documented portrait preset with no quality enum, so a page still renders.

Audio and images are processed in memory and never persisted server-side;
stories are saved only on the device, in IndexedDB.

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

Per story (~1 cover + 6 pages) OpenAI usage is dominated by images —
transcription, analysis and story text are cents.

The original estimate of roughly **€0.45–0.60** per story was based on
`gpt-image-1` at medium quality. The default is now `gpt-image-2`, which always
processes reference images at high fidelity and therefore bills more input tokens
per edit call; it also reasons about composition before rendering, so expect
higher latency than the ~30–45 s cover / ~1.5–3 min full story that gpt-image-1
gave. Re-measure both cost and latency on your own account before relying on
either figure — verify against current OpenAI pricing. These numbers are
deliberately not shown anywhere in the app.

Latency matters for deployment: image generation must finish inside your
platform's function timeout. Vercel's Hobby plan caps functions at 60 s, below
the `maxDuration = 120` these routes declare, so slow illustrations can 504
there. A failed page degrades to the text-only fallback rather than breaking the
story, but a plan allowing the full 120 s is recommended.
