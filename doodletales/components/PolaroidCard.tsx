"use client";

import type { ReactNode } from "react";

interface PolaroidCardProps {
  children: ReactNode;
  /** Small static wobble, e.g. "-rotate-2" | "rotate-1" */
  rotate?: string;
  /** Show the CSS tape corners */
  tape?: boolean;
  className?: string;
}

/** White-bordered polaroid-style card with CSS tape corners and a wobble. */
export default function PolaroidCard({
  children,
  rotate = "-rotate-2",
  tape = true,
  className = "",
}: PolaroidCardProps) {
  return (
    <div
      className={`relative bg-white p-2 pb-7 shadow-sticker ${rotate} ${className}`}
    >
      {tape && (
        <>
          <span
            aria-hidden
            className="absolute -top-3 left-3 z-10 h-6 w-14 -rotate-12 rounded-sm bg-sunbeam/60 shadow-sm"
          />
          <span
            aria-hidden
            className="absolute -top-3 right-3 z-10 h-6 w-14 rotate-12 rounded-sm bg-sunbeam/60 shadow-sm"
          />
        </>
      )}
      {children}
    </div>
  );
}
