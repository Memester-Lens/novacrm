"use client";

import { useEffect, useRef, useState } from "react";
import BigButton from "./BigButton";
import { deleteStory, getStory, listStories } from "@/lib/db";
import { useStore } from "@/lib/store";
import { strings } from "@/lib/strings";
import type { Story, StorySummary } from "@/lib/types";
import { useObjectUrl } from "@/lib/useObjectUrl";

const STAR = {
  clipPath:
    "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)",
};

interface StoryShelfProps {
  onOpen: (story: Story) => void;
}

function EmptyDoodle() {
  return (
    <div className="flex flex-col items-center gap-4 py-6">
      {/* A doodle made of CSS shapes — no image assets */}
      <div
        aria-hidden
        className="relative h-36 w-28 -rotate-2 rounded-xl border-[3px] border-dashed border-ink/30 bg-white/50"
      >
        <span className="absolute -right-2 -top-2 h-7 w-7 bg-sunbeam" style={STAR} />
        <div className="absolute left-1/2 top-6 h-12 w-12 -translate-x-1/2 rounded-full border-[3px] border-ink/40">
          <span className="absolute left-2.5 top-3 h-1.5 w-1.5 rounded-full bg-ink/40" />
          <span className="absolute right-2.5 top-3 h-1.5 w-1.5 rounded-full bg-ink/40" />
          <span className="absolute bottom-2 left-1/2 h-3 w-5 -translate-x-1/2 rounded-b-full border-b-[3px] border-ink/40" />
        </div>
        <div className="absolute bottom-4 left-1/2 h-8 w-10 -translate-x-1/2 rounded-b-lg border-[3px] border-t-0 border-ink/25" />
      </div>
      <p className="text-sm text-ink/60">{strings.shelfEmpty}</p>
    </div>
  );
}

function ShelfCard({
  summary,
  rotate,
  onOpen,
  onLongPress,
}: {
  summary: StorySummary;
  rotate: string;
  onOpen: () => void;
  onLongPress: () => void;
}) {
  const coverUrl = useObjectUrl(summary.coverBlob);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFired = useRef(false);

  const startPress = () => {
    longPressFired.current = false;
    pressTimer.current = setTimeout(() => {
      longPressFired.current = true;
      onLongPress();
    }, 550);
  };
  const endPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };

  return (
    <div
      className={`relative w-36 flex-none select-none ${rotate}`}
      onContextMenu={(e) => e.preventDefault()}
    >
      <button
        type="button"
        className="w-full bg-white p-1.5 pb-2 text-left shadow-sticker active:translate-y-[2px] active:shadow-none"
        onPointerDown={startPress}
        onPointerUp={endPress}
        onPointerLeave={endPress}
        onPointerCancel={endPress}
        onClick={() => {
          if (longPressFired.current) return; // long-press → confirm, not open
          onOpen();
        }}
      >
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt=""
            className="aspect-[3/4] w-full object-cover"
            draggable={false}
          />
        ) : (
          <div className="flex aspect-[3/4] w-full items-center justify-center bg-cobalt">
            <span aria-hidden className="h-9 w-9 bg-sunbeam" style={STAR} />
          </div>
        )}
        <p className="mt-1.5 line-clamp-1 px-1 font-display text-sm font-semibold">
          {summary.title}
        </p>
      </button>
    </div>
  );
}

export default function StoryShelf({ onOpen }: StoryShelfProps) {
  const [items, setItems] = useState<StorySummary[] | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  // Re-list when a story finishes saving while the user is sitting on Home.
  const savedFlag = useStore((s) => s.saved);

  useEffect(() => {
    let cancelled = false;
    listStories()
      .then((list) => {
        if (!cancelled) setItems(list);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [savedFlag]);

  async function open(id: string) {
    const story = await getStory(id);
    if (story) onOpen(story);
  }

  async function remove(id: string) {
    await deleteStory(id);
    setItems((prev) => (prev ? prev.filter((s) => s.id !== id) : prev));
  }

  return (
    <section className="mt-12 w-full">
      <h2 className="rotate-1 font-display text-xl font-bold text-ink/80">
        {strings.shelfTitle}
      </h2>
      {items === null ? (
        <div className="h-44" />
      ) : items.length === 0 ? (
        <EmptyDoodle />
      ) : (
        <div className="scrollbar-hidden -mx-5 mt-4 flex gap-4 overflow-x-auto px-5 pb-3 pt-3">
          {items.map((summary, i) => (
            <ShelfCard
              key={summary.id}
              summary={summary}
              rotate={i % 2 === 0 ? "-rotate-1" : "rotate-1"}
              onOpen={() => void open(summary.id)}
              onLongPress={() => setDeletingId(summary.id)}
            />
          ))}
        </div>
      )}

      {deletingId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40">
          <div className="w-full max-w-[430px] rounded-t-3xl bg-cream px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-7">
            <p className="text-center font-display text-2xl font-bold">
              {strings.shelfDeleteConfirm}
            </p>
            <div className="mt-6 flex flex-col items-center gap-3">
              <BigButton className="w-full" onClick={() => setDeletingId(null)}>
                {strings.shelfKeep}
              </BigButton>
              <BigButton
                variant="text"
                onClick={() => {
                  void remove(deletingId);
                  setDeletingId(null);
                }}
              >
                {strings.shelfDelete}
              </BigButton>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
