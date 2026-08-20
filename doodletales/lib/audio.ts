/**
 * MediaRecorder helper. Mic permission is requested only when this is called
 * (i.e. when the child first taps the mic button), never on page load.
 */

export interface ActiveRecording {
  mimeType: string;
  /** Stop recording, release the microphone, resolve with the audio blob. */
  stop: () => Promise<Blob>;
  /** Abandon the recording (releases the mic, discards audio). */
  cancel: () => void;
}

/** Prefer webm/opus, fall back to mp4 (Safari/iOS). */
export function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

/** Throws if the user denies mic permission (caller shows the friendly card). */
export async function startRecording(): Promise<ActiveRecording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = pickMimeType();
  const recorder = new MediaRecorder(
    stream,
    mimeType ? { mimeType } : undefined
  );
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  recorder.start();

  const releaseMic = () => stream.getTracks().forEach((t) => t.stop());

  return {
    mimeType: recorder.mimeType || mimeType || "audio/webm",
    stop: () =>
      new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          releaseMic();
          resolve(
            new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" })
          );
        };
        recorder.stop();
      }),
    cancel: () => {
      try {
        recorder.onstop = null;
        if (recorder.state !== "inactive") recorder.stop();
      } finally {
        releaseMic();
      }
    },
  };
}
