"use client";

interface PageDotsProps {
  count: number;
  current: number;
}

/** Small semi-transparent dots at top center; the current one is fluoro pink. */
export default function PageDots({ count, current }: PageDotsProps) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+10px)] z-20 flex justify-center gap-1.5"
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={`h-2 rounded-full transition-all duration-200 ${
            i === current ? "w-4 bg-pink" : "w-2 bg-ink/25"
          }`}
        />
      ))}
    </div>
  );
}
