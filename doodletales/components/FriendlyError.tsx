"use client";

import BigButton from "./BigButton";
import { strings } from "@/lib/strings";
import type { PipelineError } from "@/lib/types";

interface FriendlyErrorProps {
  kind: PipelineError;
  onRetry: () => void;
}

/** Full-screen friendly failure — warm words, one retry button, never a stack trace. */
export default function FriendlyError({ kind, onRetry }: FriendlyErrorProps) {
  const message =
    kind === "offline" ? strings.errorOffline : strings.errorHiccup;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-8 px-8 text-center">
      <span className="animate-bob text-7xl" aria-hidden>
        {kind === "offline" ? "📡" : "🪄"}
      </span>
      <p className="-rotate-1 font-display text-3xl font-bold">{message}</p>
      <BigButton size="hero" onClick={onRetry}>
        {strings.errorRetry}
      </BigButton>
    </main>
  );
}
