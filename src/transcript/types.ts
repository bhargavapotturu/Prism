/**
 * A single captioned segment from a YouTube transcript.
 */
export interface TranscriptSegment {
  /** Start time in seconds (inclusive). */
  startSec: number;
  /** End time in seconds (exclusive, i.e. startSec + duration). */
  endSec: number;
  /** Plain-text content of the caption segment. */
  text: string;
}

/**
 * Payload carried by NoTranscriptError when no captions are available.
 *
 * TODO: ui-engineer to populate fallback payload from page DOM
 * (title, description, channel are scraped by the content script in Phase 3).
 * For now these are always undefined because fetchTranscript runs in the
 * background service worker and has no DOM access.
 */
export interface NoTranscriptPayload {
  title?: string;
  description?: string;
  channel?: string;
}

/**
 * Thrown by fetchTranscript when no captions exist for the requested video.
 */
export class NoTranscriptError extends Error {
  readonly payload: NoTranscriptPayload;

  constructor(videoId: string, payload: NoTranscriptPayload = {}) {
    super(
      `No captions available for video "${videoId}". ` +
        `Enable auto-captions or provide a video with subtitles.`
    );
    this.name = "NoTranscriptError";
    this.payload = payload;
    // Maintain proper prototype chain in transpiled code.
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
