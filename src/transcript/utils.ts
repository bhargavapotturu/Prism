import type { TranscriptSegment } from "./types.js";

/**
 * Returns all transcript segments whose startSec is at or before playheadSec.
 *
 * Spoiler-safe: the caller can pass the current video playhead position to
 * restrict the context window sent to the LLM to only content the user has
 * already watched.
 *
 * @pure — does not mutate the input array.
 */
export function getTranscriptUpTo(
  transcript: TranscriptSegment[],
  playheadSec: number
): TranscriptSegment[] {
  return transcript.filter((seg) => seg.startSec <= playheadSec);
}

/**
 * Formats transcript segments for insertion into an LLM prompt.
 *
 * Each line is:  [mm:ss] text\n
 * Minutes and seconds are zero-padded to 2 digits.
 *
 * Hour handling: minutes can exceed 59 when a video is longer than one hour
 * (e.g. 3600 s → "[60:00] …"). This is intentional — the format stays
 * consistent with the YouTube timestamp style shown to the user, and
 * `[mm:ss]` remains unambiguous because hours are folded into minutes.
 *
 * The llm-client agent should document the citation format it expects from the
 * model; this function is the canonical source of truth for that format.
 */
export function formatForPrompt(transcript: TranscriptSegment[]): string {
  return transcript
    .map((seg) => {
      const totalSeconds = Math.floor(seg.startSec);
      const mm = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
      const ss = String(totalSeconds % 60).padStart(2, "0");
      return `[${mm}:${ss}] ${seg.text}`;
    })
    .join("\n");
}
