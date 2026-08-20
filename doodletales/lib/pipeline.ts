import { saveStory } from "./db";
import { useStore } from "./store";
import type { CharacterSheet, Story, StoryModelOutput } from "./types";

/**
 * Client-side orchestration of the four API routes, in order:
 *   transcribe → analyze → story → image (once per page, concurrency 2, cover first)
 *
 * The pipeline is resumable: stages whose outputs are already in the store are
 * skipped. That is what makes "Try again" reuse the stored photo + audio after
 * a story failure, and re-run ONLY the images when every image failed.
 */

const IMAGE_CONCURRENCY = 2;
const CLIENT_RETRY_DELAY_MS = 1200;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** fetch that retries once on network failure or 5xx (never on 422). */
async function callRoute(
  url: string,
  init: RequestInit,
  retries = 1
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.ok || res.status === 422 || attempt >= retries) return res;
    } catch (err) {
      if (attempt >= retries) throw err; // network-level failure → offline copy
    }
    await sleep(CLIENT_RETRY_DELAY_MS);
  }
}

function b64ToBlob(b64: string, type: string): Blob {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

function audioFileName(blob: Blob): string {
  return blob.type.includes("mp4") ? "story.mp4" : "story.webm";
}

class RouteFailed extends Error {}

export async function startPipeline(): Promise<void> {
  const store = useStore.getState();
  if (store.pipelineRunning) return;
  if (!store.drawingBlob || (!store.audioBlob && !store.transcript)) return;

  const runId = store.runId;
  const alive = () => useStore.getState().runId === runId;

  useStore.setState({ pipelineRunning: true, pipelineError: null });

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    useStore.setState({ pipelineRunning: false, pipelineError: "offline" });
    return;
  }

  try {
    // ── 1. Transcribe ──────────────────────────────────────────────────────
    let transcript = useStore.getState().transcript;
    if (!transcript) {
      useStore.setState({ currentTask: "transcribe" });
      const audio = useStore.getState().audioBlob!;
      const form = new FormData();
      form.append("audio", audio, audioFileName(audio));
      const res = await callRoute("/api/transcribe", { method: "POST", body: form });
      if (res.status === 422) {
        const body = await res.json().catch(() => ({ error: "too_short" }));
        if (!alive()) return;
        useStore
          .getState()
          .returnToRecord(body.error === "moderation" ? "moderation" : "too_short");
        return;
      }
      if (!res.ok) throw new RouteFailed("transcribe");
      const body = await res.json();
      transcript = String(body.transcript ?? "");
      if (!alive()) return;
      useStore.setState({ transcript });
    }

    // ── 2. Analyze the drawing ─────────────────────────────────────────────
    let sheet = useStore.getState().characterSheet;
    if (!sheet) {
      useStore.setState({ currentTask: "analyze" });
      const form = new FormData();
      form.append("image", useStore.getState().drawingBlob!, "drawing.jpg");
      const res = await callRoute("/api/analyze", { method: "POST", body: form });
      if (!res.ok) throw new RouteFailed("analyze");
      const body = await res.json();
      sheet = body.characterSheet as CharacterSheet;
      if (!alive()) return;
      useStore.setState({ characterSheet: sheet });
    }

    // ── 3. Write the story ─────────────────────────────────────────────────
    let story = useStore.getState().story;
    if (!story) {
      useStore.setState({ currentTask: "story" });
      const res = await callRoute("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, characterSheet: sheet }),
      });
      if (!res.ok) throw new RouteFailed("story");
      const body = await res.json();
      const model = body.story as StoryModelOutput;
      story = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        title: model.title,
        heroName: model.heroName,
        language: model.language,
        drawingBlob: useStore.getState().drawingBlob!,
        coverScene: model.coverScene,
        cover: { scene: model.coverScene, caption: "", status: "pending" },
        pages: model.pages.map((p) => ({
          scene: p.scene,
          caption: p.caption,
          status: "pending" as const,
        })),
      };
      if (!alive()) return;
      useStore.getState().setStory(story);
    }

    // ── 4. Paint the pages (concurrency 2, cover first, page order) ────────
    useStore.setState({ currentTask: "images" });
    await generateImages(runId, sheet!);
    if (!alive()) return;

    const finished = useStore.getState().story;
    if (!finished) return;
    const all = [finished.cover, ...finished.pages];
    const everyFailed = all.every((p) => p.status === "failed");
    if (everyFailed) {
      useStore.setState({
        pipelineRunning: false,
        currentTask: null,
        pipelineError: "images",
      });
      return;
    }

    // Auto-save to the shelf once, when every page has resolved.
    if (!useStore.getState().saved) {
      try {
        await saveStory(finished);
        if (alive()) useStore.setState({ saved: true });
      } catch (err) {
        console.log("shelf save failed", err);
      }
    }
    if (alive()) {
      useStore.setState({ pipelineRunning: false, currentTask: null });
    }
  } catch (err) {
    if (!alive()) return;
    const offline =
      (typeof navigator !== "undefined" && !navigator.onLine) ||
      err instanceof TypeError; // fetch throws TypeError on network failure
    useStore.setState({
      pipelineRunning: false,
      currentTask: null,
      pipelineError: offline ? "offline" : "hiccup",
    });
  }
}

async function generateImages(runId: number, sheet: CharacterSheet): Promise<void> {
  const alive = () => useStore.getState().runId === runId;
  const store = useStore.getState();
  const story = store.story;
  const drawing = store.drawingBlob;
  if (!story || !drawing) return;

  // Re-queue anything not yet ready — failed pages get a fresh chance on retry.
  const jobs: ("cover" | number)[] = [];
  if (story.cover.status !== "ready") jobs.push("cover");
  story.pages.forEach((page, i) => {
    if (page.status !== "ready") jobs.push(i);
  });
  jobs.forEach((job) => {
    const target = job === "cover" ? story.cover : story.pages[job as number];
    if (target.status === "failed") useStore.getState().setPageStatus(job, "pending");
  });

  let next = 0;
  const worker = async () => {
    while (alive()) {
      const job = jobs[next++];
      if (job === undefined) return;
      const page = job === "cover" ? story.cover : story.pages[job as number];
      try {
        const form = new FormData();
        form.append("image", drawing, "drawing.jpg");
        form.append("scene", page.scene);
        form.append("characterSheet", JSON.stringify(sheet));
        form.append("kind", job === "cover" ? "cover" : "page");
        // The server already retries once internally — no extra client retry.
        const res = await callRoute("/api/image", { method: "POST", body: form }, 0);
        if (!res.ok) throw new RouteFailed("image");
        const body = await res.json();
        const blob = b64ToBlob(String(body.b64), "image/png");
        if (!alive()) return;
        useStore.getState().setPageStatus(job, "ready", blob);
      } catch {
        if (!alive()) return;
        useStore.getState().setPageStatus(job, "failed");
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(IMAGE_CONCURRENCY, jobs.length) }, worker)
  );
}
