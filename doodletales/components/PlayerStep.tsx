"use client";

import { useCallback, useRef, useState } from "react";
import BigButton from "./BigButton";
import PageDots from "./PageDots";
import PolaroidCard from "./PolaroidCard";
import { strings } from "@/lib/strings";
import type { Story, StoryPage } from "@/lib/types";
import { useObjectUrl } from "@/lib/useObjectUrl";

interface PlayerStepProps {
  story: Story;
  /** Show the "Saved to your shelf ✓" line on the end page. */
  saved: boolean;
  /** Close (✕ → confirm) — return Home / close the shelf player. */
  onExit: () => void;
  /** "New story" on the end page — resets the flow, returns Home. */
  onNewStory: () => void;
}

const STAR = {
  clipPath:
    "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)",
};

function FadeImg({ blob, className = "" }: { blob?: Blob; className?: string }) {
  const url = useObjectUrl(blob);
  const [loaded, setLoaded] = useState(false);
  if (!url) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      draggable={false}
      onLoad={() => setLoaded(true)}
      className={`${className} transition-opacity duration-300 ${
        loaded ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}

/** Cream "still painting" state — shown when the child swipes ahead of generation. */
function PaintingState({ caption }: { caption: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 bg-cream px-8 text-center">
      {caption && (
        <p className="font-body text-[18px] leading-snug text-ink">{caption}</p>
      )}
      <span className="animate-bob text-4xl" aria-hidden>
        🖌️
      </span>
      <p className="font-display text-lg text-ink/70">{strings.playerPainting}</p>
    </div>
  );
}

/** Cobalt paper fallback for a permanently failed image — the story continues. */
function FailedState({ text }: { text: string }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-cobalt px-10 text-center">
      <span aria-hidden className="absolute left-[12%] top-[16%] h-10 w-10 bg-sunbeam" style={STAR} />
      <span aria-hidden className="absolute right-[10%] top-[30%] h-7 w-7 bg-pink" style={STAR} />
      <span aria-hidden className="absolute bottom-[18%] left-[18%] h-8 w-8 bg-cream" style={STAR} />
      <p className="font-display text-3xl font-bold leading-snug text-cream">{text}</p>
    </div>
  );
}

function TapZones({
  onPrev,
  onNext,
}: {
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <>
      <button
        type="button"
        aria-label={strings.playerPrev}
        onClick={onPrev}
        className="absolute inset-y-0 left-0 z-10 w-[20%] cursor-default"
      />
      <button
        type="button"
        aria-label={strings.playerNext}
        onClick={onNext}
        className="absolute inset-y-0 right-0 z-10 w-[40%] cursor-default"
      />
    </>
  );
}

function CoverPage({ story }: { story: Story }) {
  if (story.cover.status === "ready") {
    return (
      <>
        <FadeImg blob={story.cover.imageBlob} className="h-full w-full object-cover" />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[45%]"
          style={{
            background:
              "linear-gradient(to bottom, transparent, rgba(34,37,76,.75))",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 flex justify-center px-8 pb-[calc(env(safe-area-inset-bottom)+64px)]">
          <h1 className="-rotate-1 text-center font-display text-4xl font-bold leading-tight text-white drop-shadow-sm">
            {story.title}
          </h1>
        </div>
      </>
    );
  }
  if (story.cover.status === "failed") {
    return <FailedState text={story.title} />;
  }
  return <PaintingState caption={story.title} />;
}

function StoryPageView({ page }: { page: StoryPage }) {
  if (page.status === "ready") {
    return (
      <>
        <FadeImg blob={page.imageBlob} className="h-full w-full object-cover" />
        <div className="absolute inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+20px)] z-20">
          <div className="rounded-[20px] bg-cream p-4 shadow-sticker">
            <p className="line-clamp-2 text-center font-body text-[18px] leading-snug text-ink">
              {page.caption}
            </p>
          </div>
        </div>
      </>
    );
  }
  if (page.status === "failed") {
    return <FailedState text={page.caption} />;
  }
  return <PaintingState caption={page.caption} />;
}

function EndPage({
  story,
  saved,
  onReadAgain,
  onNewStory,
}: {
  story: Story;
  saved: boolean;
  onReadAgain: () => void;
  onNewStory: () => void;
}) {
  const drawingUrl = useObjectUrl(story.drawingBlob);
  const heroUrl = useObjectUrl(story.cover.imageBlob);
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-7 bg-cream px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-[calc(env(safe-area-inset-top)+24px)]">
      {/* The before/after — the brand moment */}
      <div className="flex items-center justify-center gap-3">
        <PolaroidCard rotate="-rotate-3" tape className="w-[38%] max-w-[150px]">
          {drawingUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={drawingUrl}
              alt=""
              className="aspect-[3/4] w-full object-cover"
              draggable={false}
            />
          )}
        </PolaroidCard>
        <PolaroidCard rotate="rotate-3" tape className="w-[38%] max-w-[150px]">
          {heroUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={heroUrl}
              alt=""
              className="aspect-[3/4] w-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="flex aspect-[3/4] w-full items-center justify-center bg-cobalt">
              <span aria-hidden className="h-10 w-10 bg-sunbeam" style={STAR} />
            </div>
          )}
        </PolaroidCard>
      </div>

      <h2 className="rotate-1 font-display text-5xl font-bold">
        {strings.playerTheEnd}
      </h2>

      <div className="flex w-full max-w-[300px] flex-col items-center gap-3">
        <BigButton variant="sunbeam" className="w-full" onClick={onReadAgain}>
          {strings.playerReadAgain}
        </BigButton>
        <BigButton className="w-full" onClick={onNewStory}>
          {strings.playerNewStory}
        </BigButton>
      </div>

      {saved && (
        <p className="text-sm font-semibold text-grass">{strings.playerSaved}</p>
      )}
    </div>
  );
}

export default function PlayerStep({
  story,
  saved,
  onExit,
  onNewStory,
}: PlayerStepProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const total = story.pages.length + 2; // cover + pages + end

  const goTo = useCallback((index: number, smooth = true) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  const onScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    setCurrent(
      Math.max(0, Math.min(total - 1, Math.round(el.scrollLeft / el.clientWidth)))
    );
  };

  const prev = () => goTo(Math.max(0, current - 1));
  const next = () => goTo(Math.min(total - 1, current + 1));

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-cream">
      <div className="relative h-dvh w-full max-w-[430px]">
        <div
          ref={scrollerRef}
          onScroll={onScroll}
          className="scrollbar-hidden flex h-dvh w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain"
        >
          {/* Page 0 — cover */}
          <section className="relative h-full w-full flex-none snap-center overflow-hidden">
            <CoverPage story={story} />
            <TapZones onPrev={prev} onNext={next} />
          </section>

          {/* Pages 1..N — story pages */}
          {story.pages.map((page, i) => (
            <section
              key={i}
              className="relative h-full w-full flex-none snap-center overflow-hidden"
            >
              <StoryPageView page={page} />
              <TapZones onPrev={prev} onNext={next} />
            </section>
          ))}

          {/* Last page — The End */}
          <section className="relative h-full w-full flex-none snap-center overflow-hidden">
            <EndPage
              story={story}
              saved={saved}
              onReadAgain={() => goTo(0, false)}
              onNewStory={onNewStory}
            />
          </section>
        </div>

        <PageDots count={total} current={current} />

        <button
          type="button"
          aria-label={strings.playerClose}
          onClick={() => setConfirmLeave(true)}
          className="absolute left-3 top-[calc(env(safe-area-inset-top)+10px)] z-30 flex h-14 w-14 items-center justify-center rounded-full bg-ink/30 text-xl text-white active:bg-ink/50"
        >
          ✕
        </button>

        {confirmLeave && (
          <div className="absolute inset-0 z-50 flex items-end justify-center bg-ink/40">
            <div className="w-full rounded-t-3xl bg-cream px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-7">
              <p className="text-center font-display text-2xl font-bold">
                {strings.playerLeaveTitle}
              </p>
              <div className="mt-6 flex flex-col items-center gap-3">
                <BigButton
                  className="w-full"
                  onClick={() => setConfirmLeave(false)}
                >
                  {strings.playerStay}
                </BigButton>
                <BigButton variant="text" onClick={onExit}>
                  {strings.playerLeave}
                </BigButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
