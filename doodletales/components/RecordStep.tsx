"use client";

import { useEffect, useRef, useState } from "react";
import BigButton from "./BigButton";
import PolaroidCard from "./PolaroidCard";
import { startRecording, type ActiveRecording } from "@/lib/audio";
import { useStore } from "@/lib/store";
import { strings } from "@/lib/strings";
import { useObjectUrl } from "@/lib/useObjectUrl";

const MAX_SECONDS = 90;

type Phase = "idle" | "recording" | "done" | "denied";

export default function RecordStep() {
  const drawingBlob = useStore((s) => s.drawingBlob);
  const notice = useStore((s) => s.recordNotice);
  const clearRecordNotice = useStore((s) => s.clearRecordNotice);
  const setAudio = useStore((s) => s.setAudio);
  const setStep = useStore((s) => s.setStep);

  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [hitCap, setHitCap] = useState(false);

  const recRef = useRef<ActiveRecording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stoppingRef = useRef(false);

  const drawingUrl = useObjectUrl(drawingBlob);
  const audioUrl = useObjectUrl(audioBlob);

  useEffect(() => {
    // Release the mic if the child navigates away mid-recording.
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recRef.current?.cancel();
    };
  }, []);

  // Hard cap: auto-stop at 90 s with the friendly "big story" line.
  useEffect(() => {
    if (phase === "recording" && seconds >= MAX_SECONDS) {
      void finishRecording(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, phase]);

  async function beginRecording() {
    clearRecordNotice();
    setHitCap(false);
    try {
      // Mic permission is requested here, on first tap — never on page load.
      const rec = await startRecording();
      recRef.current = rec;
      stoppingRef.current = false;
      setSeconds(0);
      setPhase("recording");
      timerRef.current = setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setPhase("denied");
    }
  }

  async function finishRecording(auto = false) {
    if (stoppingRef.current || !recRef.current) return;
    stoppingRef.current = true;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const blob = await recRef.current.stop();
    recRef.current = null;
    setAudioBlob(blob);
    setHitCap(auto);
    setPhase("done");
  }

  function makeStory() {
    if (!audioBlob) return;
    setAudio(audioBlob);
    clearRecordNotice();
    setStep("magic");
  }

  function recordAgain() {
    setAudioBlob(null);
    setHitCap(false);
    setPhase("idle");
  }

  const minutes = Math.floor(seconds / 60);
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <main
      className={`mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center px-5 pb-10 pt-[calc(env(safe-area-inset-top)+24px)] ${
        phase === "recording" ? "recording" : ""
      }`}
    >
      {/* The drawing stays visible — the child talks about it */}
      {drawingUrl && (
        <PolaroidCard rotate="-rotate-2" className="w-36" tape>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={drawingUrl}
            alt=""
            className="aspect-square w-full object-cover"
            draggable={false}
          />
        </PolaroidCard>
      )}

      <h1 className="mt-6 rotate-1 text-center font-display text-4xl font-bold">
        {strings.recordHeadline}
      </h1>
      <p className="mt-2 max-w-[300px] text-center text-sm text-ink/70">
        {strings.recordHelper}
      </p>

      {notice && (
        <div className="mt-4 w-full rounded-2xl border-2 border-ink bg-sunbeam/60 px-5 py-4 text-center font-display text-lg shadow-sticker">
          {notice === "too_short" ? strings.recordTooShort : strings.recordModeration}
        </div>
      )}

      {phase === "denied" ? (
        <div className="mt-10 flex w-full flex-col items-center gap-5 rounded-3xl border-2 border-ink bg-white px-6 py-8 text-center shadow-sticker">
          <span className="text-5xl" aria-hidden>
            🎤
          </span>
          <p className="font-display text-xl">{strings.recordMicDenied}</p>
          <BigButton variant="sunbeam" onClick={beginRecording}>
            {strings.recordMicRetry}
          </BigButton>
        </div>
      ) : phase === "done" && audioBlob ? (
        <>
          {hitCap && (
            <p className="mt-6 text-center font-display text-lg">
              {strings.recordBigStory}
            </p>
          )}
          {audioUrl && (
            <audio
              controls
              src={audioUrl}
              className="mt-8 w-full max-w-[320px]"
            />
          )}
          <div className="mt-auto flex w-full flex-col items-center gap-3 pt-10">
            <BigButton size="hero" onClick={makeStory}>
              {strings.recordMake}
            </BigButton>
            <BigButton variant="text" onClick={recordAgain}>
              {strings.recordAgain}
            </BigButton>
          </div>
        </>
      ) : (
        <>
          <div className="mt-auto flex flex-col items-center gap-5 pt-8">
            {phase === "recording" && (
              <>
                <p className="font-display text-2xl tabular-nums">
                  {minutes}:{secs}
                </p>
                <div className="eq" aria-hidden>
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              </>
            )}
            <button
              type="button"
              onClick={phase === "recording" ? () => finishRecording() : beginRecording}
              aria-label={
                phase === "recording" ? strings.recordTapToStop : strings.recordTapToStart
              }
              className={`relative z-0 flex h-24 w-24 items-center justify-center rounded-full border-2 border-ink bg-pink text-4xl shadow-sticker active:translate-y-[2px] active:shadow-none ${
                phase === "recording" ? "mic-pulse" : ""
              }`}
            >
              <span aria-hidden>🎤</span>
            </button>
            <p className="pb-2 text-sm text-ink/60">
              {phase === "recording"
                ? strings.recordTapToStop
                : strings.recordTapToStart}
            </p>
          </div>
          <div className="pb-2" />
        </>
      )}
    </main>
  );
}
