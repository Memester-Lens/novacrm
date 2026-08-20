import { create } from "zustand";
import type {
  CharacterSheet,
  FlowStep,
  PipelineError,
  PipelineTask,
  RecordNotice,
  Story,
} from "./types";

interface CreateFlowState {
  step: FlowStep;
  /** Bumped on reset — in-flight pipeline work from an older run checks this
   *  and silently drops its results instead of writing into a new story. */
  runId: number;

  // Inputs (kept across retries so the child never redoes capture/recording)
  drawingBlob: Blob | null;
  audioBlob: Blob | null;

  // Pipeline outputs
  transcript: string | null;
  characterSheet: CharacterSheet | null;
  story: Story | null;

  // Progress
  pipelineRunning: boolean;
  currentTask: PipelineTask | null;
  imagesDone: number; // resolved images (ready or failed)
  imagesTotal: number; // cover + pages
  saved: boolean;

  // Friendly failure states
  pipelineError: PipelineError | null;
  recordNotice: RecordNotice | null;

  // Actions
  setStep: (step: FlowStep) => void;
  setDrawing: (blob: Blob) => void;
  setAudio: (blob: Blob) => void;
  setTranscript: (t: string) => void;
  setCharacterSheet: (sheet: CharacterSheet) => void;
  setStory: (story: Story) => void;
  setPageStatus: (
    target: "cover" | number,
    status: "pending" | "ready" | "failed",
    blob?: Blob
  ) => void;
  setTask: (task: PipelineTask | null) => void;
  setPipelineRunning: (running: boolean) => void;
  setPipelineError: (error: PipelineError | null) => void;
  setSaved: (saved: boolean) => void;
  clearRecordNotice: () => void;
  /** 422 from transcribe: clear the audio, keep the photo, back to Record. */
  returnToRecord: (notice: RecordNotice) => void;
  reset: () => void;
}

const initial = {
  step: "capture" as FlowStep,
  drawingBlob: null,
  audioBlob: null,
  transcript: null,
  characterSheet: null,
  story: null,
  pipelineRunning: false,
  currentTask: null,
  imagesDone: 0,
  imagesTotal: 0,
  saved: false,
  pipelineError: null,
  recordNotice: null,
};

export const useStore = create<CreateFlowState>()((set) => ({
  ...initial,
  runId: 0,

  setStep: (step) => set({ step }),
  setDrawing: (drawingBlob) => set({ drawingBlob }),
  setAudio: (audioBlob) => set({ audioBlob }),
  setTranscript: (transcript) => set({ transcript }),
  setCharacterSheet: (characterSheet) => set({ characterSheet }),
  setStory: (story) =>
    set({ story, imagesTotal: 1 + story.pages.length, imagesDone: 0 }),

  setPageStatus: (target, status, blob) =>
    set((state) => {
      if (!state.story) return {};
      const story: Story = { ...state.story, pages: state.story.pages.slice() };
      if (target === "cover") {
        story.cover = {
          ...story.cover,
          status,
          imageBlob: blob ?? story.cover.imageBlob,
        };
      } else {
        story.pages[target] = {
          ...story.pages[target],
          status,
          imageBlob: blob ?? story.pages[target].imageBlob,
        };
      }
      const imagesDone = [story.cover, ...story.pages].filter(
        (p) => p.status !== "pending"
      ).length;
      return { story, imagesDone };
    }),

  setTask: (currentTask) => set({ currentTask }),
  setPipelineRunning: (pipelineRunning) => set({ pipelineRunning }),
  setPipelineError: (pipelineError) => set({ pipelineError }),
  setSaved: (saved) => set({ saved }),
  clearRecordNotice: () => set({ recordNotice: null }),

  returnToRecord: (notice) =>
    set({
      step: "record",
      recordNotice: notice,
      audioBlob: null,
      transcript: null,
      pipelineRunning: false,
      currentTask: null,
      pipelineError: null,
    }),

  reset: () =>
    set((state) => ({ ...initial, runId: state.runId + 1 })),
}));
