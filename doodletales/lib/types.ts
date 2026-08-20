export type FlowStep = "capture" | "record" | "magic" | "player";

export interface CharacterSheet {
  subject: string;
  colors: string[];
  bodyShape: string;
  distinctiveFeatures: string[];
  quirks: string[];
}

export interface StoryPage {
  scene: string; // English, for the image model
  caption: string; // child's language
  status: "pending" | "ready" | "failed";
  imageBlob?: Blob; // ready pages
}

export interface Story {
  id: string; // crypto.randomUUID()
  createdAt: number;
  title: string;
  heroName: string;
  language: string;
  drawingBlob: Blob; // the original photo (kept — it's the keepsake)
  coverScene: string;
  cover: StoryPage; // scene = coverScene, caption = ""
  pages: StoryPage[];
}

/** What POST /api/story returns — the model's output, before the client
 *  assembles the full Story (ids, blobs, page statuses). */
export interface StoryModelOutput {
  title: string;
  heroName: string;
  language: string;
  coverScene: string;
  pages: { scene: string; caption: string }[];
}

/** Shelf listing entries — enough to render a card without loading full stories. */
export interface StorySummary {
  id: string;
  title: string;
  createdAt: number;
  coverBlob: Blob | null;
}

export type PipelineTask = "transcribe" | "analyze" | "story" | "images";

/** Full-screen friendly errors ("images" = every image failed → retry re-runs only images). */
export type PipelineError = "hiccup" | "offline" | "images";

/** Friendly notices shown back on the Record step. */
export type RecordNotice = "too_short" | "moderation";
