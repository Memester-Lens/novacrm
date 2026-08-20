/**
 * Every UI string in the app lives here (English for MVP).
 * Flat keyed object so a Dutch/French file can be dropped in later.
 * Tone: warm, playful, zero technical vocabulary. Max one emoji per string.
 */
export const strings = {
  // App
  appName: "Doodletales",
  appTagline: "Draw a hero, tell its story, watch it come alive ✨",

  // Home
  newStory: "✏️ New story",
  shelfTitle: "My stories",
  shelfEmpty: "Your stories will live here",
  shelfDeleteConfirm: "Delete this story?",
  shelfDelete: "Delete",
  shelfKeep: "Keep",

  // Capture
  captureHeadline: "Snap your drawing!",
  captureSubline: "Lay the drawing flat, fill the frame, only the drawing — no faces.",
  captureCamera: "📸 Take a photo",
  captureGallery: "Choose from photos",
  captureUse: "Use this one ✓",
  captureRetake: "Retake",
  capturePreparing: "Getting it ready…",

  // Record
  recordHeadline: "Tell me the story!",
  recordHelper: "Who is your hero? What happens? How does it end?",
  recordTapToStart: "Tap and tell your story",
  recordTapToStop: "Tap when you're done",
  recordBigStory: "That's a big story! Let's make it! 🎉",
  recordMake: "Make my story! ✨",
  recordAgain: "Record again",
  recordMicDenied: "We need the microphone to hear your story — check your browser settings",
  recordMicRetry: "Try again",
  recordTooShort: "Tell me a bit more about your hero! 🗣️",
  recordModeration: "Hmm, let's tell a different story! What else does your hero do?",

  // Magic (generation progress)
  magicTitle: "Making the magic…",
  magicAnalyze: "Reading your drawing… 🔍",
  magicTranscribe: "Listening to your story… 👂",
  magicStory: "Writing the pages… ✍️",
  magicPainting: "Painting page {current} of {total}… 🎨",
  magicPaintingDone: "All pages painted! 🎨",
  magicStartReading: "Start reading →",

  // Player
  playerPainting: "Painting this page… 🎨",
  playerLeaveTitle: "Leave the story?",
  playerLeave: "Leave",
  playerStay: "Keep reading",
  playerClose: "Close",
  playerNext: "Next page",
  playerPrev: "Previous page",
  playerTheEnd: "The End ⭐",
  playerReadAgain: "Read again",
  playerNewStory: "New story",
  playerSaved: "Saved to your shelf ✓",

  // Errors
  errorHiccup: "The magic hiccuped! ✨ Let's try again.",
  errorOffline: "No internet — the story elves can't hear us! 📡",
  errorRetry: "Try again",
} as const;

export type StringKey = keyof typeof strings;

/** Fill {placeholders} in a string, e.g. format(strings.magicPainting, { current: 2, total: 7 }). */
export function format(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    key in vars ? String(vars[key]) : `{${key}}`
  );
}
