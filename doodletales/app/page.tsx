"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import BigButton from "@/components/BigButton";
import PlayerStep from "@/components/PlayerStep";
import StoryShelf from "@/components/StoryShelf";
import { useStore } from "@/lib/store";
import { strings } from "@/lib/strings";
import type { Story } from "@/lib/types";

export default function Home() {
  const router = useRouter();
  const [playing, setPlaying] = useState<Story | null>(null);

  function newStory() {
    useStore.getState().reset();
    router.push("/create");
  }

  return (
    <>
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+32px)] pt-[calc(env(safe-area-inset-top)+56px)]">
        <h1 className="-rotate-2 text-center font-display text-5xl font-bold">
          {strings.appName}
        </h1>

        <div className="mt-12 w-full">
          <BigButton size="hero" onClick={newStory}>
            {strings.newStory}
          </BigButton>
        </div>

        <StoryShelf onOpen={setPlaying} />
      </main>

      {playing && (
        <PlayerStep
          story={playing}
          saved
          onExit={() => setPlaying(null)}
          onNewStory={() => {
            useStore.getState().reset();
            setPlaying(null);
          }}
        />
      )}
    </>
  );
}
