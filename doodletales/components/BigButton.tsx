"use client";

import type { ButtonHTMLAttributes } from "react";

interface BigButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** pink = primary action, sunbeam = warm secondary, outline = quiet, text = text-only */
  variant?: "pink" | "sunbeam" | "outline" | "text";
  /** hero = 72 px primary CTA, normal = 56 px */
  size?: "hero" | "normal";
}

/**
 * The one button. Pill shape, Baloo 2 semibold, ink border, "printed sticker"
 * shadow that presses down 2 px on tap. Min tap target 56 px, hero CTAs 72 px.
 */
export default function BigButton({
  variant = "pink",
  size = "normal",
  className = "",
  children,
  ...rest
}: BigButtonProps) {
  const fills: Record<string, string> = {
    pink: "bg-pink border-2 border-ink shadow-sticker active:translate-y-[2px] active:shadow-none",
    sunbeam:
      "bg-sunbeam border-2 border-ink shadow-sticker active:translate-y-[2px] active:shadow-none",
    outline:
      "bg-white border-2 border-ink shadow-sticker active:translate-y-[2px] active:shadow-none",
    text: "bg-transparent underline decoration-2 underline-offset-4 active:opacity-70",
  };
  const sizes: Record<string, string> = {
    hero: "min-h-[72px] w-full px-8 text-2xl",
    normal: "min-h-[56px] px-7 text-lg",
  };

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold text-ink transition-transform disabled:opacity-50 ${fills[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
