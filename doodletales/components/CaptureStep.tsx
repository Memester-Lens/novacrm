"use client";

import { useRef, useState, type ChangeEvent } from "react";
import BigButton from "./BigButton";
import PolaroidCard from "./PolaroidCard";
import { prepDrawing } from "@/lib/imagePrep";
import { useStore } from "@/lib/store";
import { strings } from "@/lib/strings";
import { useObjectUrl } from "@/lib/useObjectUrl";

export default function CaptureStep() {
  const setDrawing = useStore((s) => s.setDrawing);
  const setStep = useStore((s) => s.setStep);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Blob | null>(null);
  const [preparing, setPreparing] = useState(false);
  const previewUrl = useObjectUrl(preview);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!file) return; // camera cancelled → stay here, no error
    setPreparing(true);
    try {
      setPreview(await prepDrawing(file));
    } catch (err) {
      console.log("photo prep failed", err);
    } finally {
      setPreparing(false);
    }
  }

  function useThisOne() {
    if (!preview) return;
    setDrawing(preview);
    setStep("record");
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center px-5 pb-10 pt-[calc(env(safe-area-inset-top)+40px)]">
      <h1 className="-rotate-2 text-center font-display text-4xl font-bold">
        {strings.captureHeadline}
      </h1>
      <p className="mt-3 max-w-[300px] text-center text-sm text-ink/70">
        {strings.captureSubline}
      </p>

      {/* Hidden file inputs — camera capture and gallery pick */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onFile}
        aria-hidden
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFile}
        aria-hidden
      />

      {preview ? (
        <>
          <div className="mt-10 w-full animate-bob">
            <PolaroidCard rotate="rotate-1" className="mx-auto w-full max-w-[320px]">
              {previewUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt=""
                  className="aspect-[3/4] w-full object-cover"
                  draggable={false}
                />
              )}
            </PolaroidCard>
          </div>
          <div className="mt-auto flex w-full flex-col items-center gap-3 pt-10">
            <BigButton size="hero" onClick={useThisOne}>
              {strings.captureUse}
            </BigButton>
            <BigButton variant="text" onClick={() => setPreview(null)}>
              {strings.captureRetake}
            </BigButton>
          </div>
        </>
      ) : (
        <>
          {/* Doodle-style placeholder frame, pure CSS */}
          <div className="mt-10 w-full">
            <div className="mx-auto flex aspect-[3/4] w-full max-w-[280px] rotate-1 items-center justify-center rounded-2xl border-4 border-dashed border-ink/25 bg-white/40">
              <span className="text-6xl" aria-hidden>
                {preparing ? "✨" : "🖍️"}
              </span>
            </div>
            {preparing && (
              <p className="mt-4 text-center text-sm text-ink/60">
                {strings.capturePreparing}
              </p>
            )}
          </div>
          <div className="mt-auto flex w-full flex-col items-center gap-3 pt-10">
            <BigButton
              size="hero"
              onClick={() => cameraRef.current?.click()}
              disabled={preparing}
            >
              {strings.captureCamera}
            </BigButton>
            <BigButton
              variant="text"
              onClick={() => galleryRef.current?.click()}
              disabled={preparing}
            >
              {strings.captureGallery}
            </BigButton>
          </div>
        </>
      )}
    </main>
  );
}
