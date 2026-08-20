"use client";

import { useEffect } from "react";
import BigButton from "./BigButton";
import FriendlyError from "./FriendlyError";
import PolaroidCard from "./PolaroidCard";
import { startPipeline } from "@/lib/pipeline";
import { useStore } from "@/lib/store";
import { format, strings } from "@/lib/strings";
import { useObjectUrl } from "@/lib/useObjectUrl";

const CONFETTI = [
  { kind: "circle", color: "bg-pink", left: "8%", top: "14%", dur: "6s", delay: "0s" },
  { kind: "triangle", color: "border-b-sunbeam", left: "84%", top: "10%", dur: "8s", delay: "0.8s" },
  { kind: "square", color: "bg-cobalt", left: "12%", top: "62%", dur: "7s", delay: "0.3s" },
  { kind: "circle", color: "bg-sunbeam", left: "88%", top: "56%", dur: "9s", delay: "1.4s" },
  { kind: "triangle", color: "border-b-pink", left: "20%", top: "84%", dur: "7.5s", delay: "0.6s" },
  { kind: "square", color: "bg-grass", left: "76%", top: "80%", dur: "6.5s", delay: "1.1s" },
  { kind: "circle", color: "bg-cobalt", left: "50%", top: "6%", dur: "8.5s", delay: "0.2s" },
] as const;

function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          className={`confetti ${
            c.kind === "circle"
              ? `h-3 w-3 rounded-full ${c.color}`
              : c.kind === "square"
                ? `h-3 w-3 rotate-12 ${c.color}`
                : `h-0 w-0 border-x-8 border-b-[14px] border-x-transparent ${c.color}`
          }`}
          style={{ left: c.left, top: c.top, "--dur": c.dur, "--delay": c.delay } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

type ItemState = "pending" | "active" | "done";

function ChecklistRow({ state, label }: { state: ItemState; label: string }) {
  return (
    <li
      className={`flex items-center gap-3 font-display text-lg transition-opacity ${
        state === "pending" ? "opacity-35" : "opacity-100"
      }`}
    >
      <span
        aria-hidden
        className={`flex h-7 w-7 flex-none items-center justify-center rounded-full border-2 border-ink text-sm font-bold ${
          state === "done"
            ? "bg-grass text-white"
            : state === "active"
              ? "animate-pulse bg-sunbeam"
              : "bg-white"
        }`}
      >
        {state === "done" ? "✓" : ""}
      </span>
      <span>{label}</span>
    </li>
  );
}

export default function MagicStep() {
  const drawingBlob = useStore((s) => s.drawingBlob);
  const transcript = useStore((s) => s.transcript);
  const characterSheet = useStore((s) => s.characterSheet);
  const story = useStore((s) => s.story);
  const currentTask = useStore((s) => s.currentTask);
  const imagesDone = useStore((s) => s.imagesDone);
  const imagesTotal = useStore((s) => s.imagesTotal);
  const pipelineRunning = useStore((s) => s.pipelineRunning);
  const pipelineError = useStore((s) => s.pipelineError);
  const setStep = useStore((s) => s.setStep);

  const drawingUrl = useObjectUrl(drawingBlob);

  useEffect(() => {
    // startPipeline is idempotent (pipelineRunning guard), safe under StrictMode.
    void startPipeline();
  }, []);

  if (pipelineError) {
    return <FriendlyError kind={pipelineError} onRetry={() => void startPipeline()} />;
  }

  const paintingDone =
    !!story && !pipelineRunning && imagesDone >= imagesTotal && imagesTotal > 0;
  const canRead =
    !!story && (story.cover.status === "ready" || paintingDone);

  const rows: { state: ItemState; label: string }[] = [
    {
      state: characterSheet ? "done" : currentTask === "analyze" ? "active" : "pending",
      label: strings.magicAnalyze,
    },
    {
      state: transcript ? "done" : currentTask === "transcribe" ? "active" : "pending",
      label: strings.magicTranscribe,
    },
    {
      state: story ? "done" : currentTask === "story" ? "active" : "pending",
      label: strings.magicStory,
    },
    {
      state: paintingDone ? "done" : currentTask === "images" ? "active" : "pending",
      label: paintingDone
        ? strings.magicPaintingDone
        : format(strings.magicPainting, {
            current: Math.min(imagesDone + 1, Math.max(imagesTotal, 1)),
            total: imagesTotal > 0 ? imagesTotal : "…",
          }),
    },
  ];

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center px-6 pb-10 pt-[calc(env(safe-area-inset-top)+48px)]">
      <Confetti />

      <div className="animate-bob">
        <PolaroidCard rotate="rotate-2" className="w-52">
          {drawingUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={drawingUrl}
              alt=""
              className="aspect-square w-full object-cover"
              draggable={false}
            />
          )}
        </PolaroidCard>
      </div>

      <h1 className="mt-8 -rotate-1 text-center font-display text-3xl font-bold">
        {strings.magicTitle}
      </h1>

      <ul className="mt-8 flex w-full max-w-[300px] flex-col gap-4">
        {rows.map((row, i) => (
          <ChecklistRow key={i} state={row.state} label={row.label} />
        ))}
      </ul>

      {canRead && (
        <div className="mt-auto w-full pt-10">
          <BigButton size="hero" onClick={() => setStep("player")}>
            {strings.magicStartReading}
          </BigButton>
        </div>
      )}
    </main>
  );
}
