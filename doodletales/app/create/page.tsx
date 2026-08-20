"use client";

import { useRouter } from "next/navigation";
import CaptureStep from "@/components/CaptureStep";
import MagicStep from "@/components/MagicStep";
import PlayerStep from "@/components/PlayerStep";
import RecordStep from "@/components/RecordStep";
import { useStore } from "@/lib/store";

/**
 * The whole creation flow lives on this single route as an internal state
 * machine (capture → record → magic → player) — no browser-back weirdness
 * mid-flow.
 */
export default function CreatePage() {
  const router = useRouter();
  const step = useStore((s) => s.step);
  const story = useStore((s) => s.story);
  const saved = useStore((s) => s.saved);

  if (step === "record") return <RecordStep />;
  if (step === "magic") return <MagicStep />;
  if (step === "player" && story) {
    return (
      <PlayerStep
        story={story}
        saved={saved}
        onExit={() => router.push("/")}
        onNewStory={() => {
          useStore.getState().reset();
          router.push("/");
        }}
      />
    );
  }
  return <CaptureStep />;
}
