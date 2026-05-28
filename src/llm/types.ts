/**
 * Prism — Pluggable LLM client interface.
 *
 * Implementations: `GeminiClient` (default). Designed so a future swap to
 * OpenAI/Claude is a single new file implementing this interface.
 */

import type { NoTranscriptPayload } from "../transcript/types.js";

/**
 * A multimodal image attachment carried via Chrome data URL
 * (e.g. "data:image/png;base64,iVBORw0…").
 */
export interface ImagePart {
  /** Full data URL — mime + base64 will be parsed by the client. */
  dataUrl: string;
}

/**
 * Args for a single LLM ask. The implementation is free to use cached
 * transcript context keyed by `videoId` instead of re-sending `transcriptText`.
 */
export interface AskArgs {
  /** YouTube video ID — used as the cache key for transcript context. */
  videoId: string;
  /**
   * Formatted transcript text (e.g. `[mm:ss] line`) or `null` when no
   * transcript is available; in that case the caller has put a brief
   * fallback context inside `prompt` already.
   */
  transcriptText: string | null;
  /** The user-visible prompt (built by `prompts.ts`). */
  prompt: string;
  /** Optional image to include as a multimodal part. */
  imagePart?: ImagePart;
  /**
   * Optional fallback metadata to carry when there is no transcript.
   * The prompt builder already incorporates these, but the client may
   * also use them (e.g. to label cache entries). Currently informational.
   */
  fallback?: NoTranscriptPayload;
}

/**
 * Pluggable LLM client.
 */
export interface LLMClient {
  /** Stream a response as text deltas. */
  ask(args: AskArgs): AsyncIterable<string>;
  /** Drop any cached context for the given video (e.g. on tab close). */
  invalidate(videoId: string): Promise<void>;
}
