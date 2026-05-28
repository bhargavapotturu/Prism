/**
 * Prism — Typed message schema (discriminated union).
 *
 * This file is the shared contract between the content script,
 * background service worker, and any future UI components.
 * All cross-context communication must use these types.
 */

// ---------------------------------------------------------------------------
// Shared constant
// ---------------------------------------------------------------------------

/** The port name used for long-lived connections between content and background. */
export const PORT_NAME = 'prism' as const;

// ---------------------------------------------------------------------------
// Outbound (content → background)
// ---------------------------------------------------------------------------

export interface AskQuestionMessage {
  type: 'ASK_QUESTION';
  /** Unique identifier for correlating streaming responses to this request. */
  requestId: string;
  /** The YouTube video ID (e.g. "dQw4w9WgXcQ"). */
  videoId: string;
  /** The user's question or prompt. */
  question: string;
  /** Interaction mode. */
  mode: 'answer' | 'quiz' | 'suggest';
  /** Optional screenshot of the current frame as a data URL. */
  frameDataUrl?: string;
  /** Whether to avoid spoiling content past the current playhead. */
  spoilerSafe: boolean;
  /** Current playhead position in seconds. */
  playheadSec: number;
}

export interface GetSuggestedQuestionsMessage {
  type: 'GET_SUGGESTED_QUESTIONS';
  /** Unique identifier for correlating streaming responses to this request. */
  requestId: string;
  videoId: string;
}

export interface GenerateQuizMessage {
  type: 'GENERATE_QUIZ';
  /** Unique identifier for correlating streaming responses to this request. */
  requestId: string;
  videoId: string;
}

// ---------------------------------------------------------------------------
// Inbound / streaming (background → content via port)
// ---------------------------------------------------------------------------

export interface StreamChunkMessage {
  type: 'STREAM_CHUNK';
  requestId: string;
  delta: string;
}

export interface StreamDoneMessage {
  type: 'STREAM_DONE';
  requestId: string;
}

export interface StreamErrorMessage {
  type: 'STREAM_ERROR';
  requestId: string;
  error: string;
}

// ---------------------------------------------------------------------------
// Discriminated union — all Prism messages
// ---------------------------------------------------------------------------

export type PrismMessage =
  | AskQuestionMessage
  | GetSuggestedQuestionsMessage
  | GenerateQuizMessage
  | StreamChunkMessage
  | StreamDoneMessage
  | StreamErrorMessage;

// ---------------------------------------------------------------------------
// Narrow type guards
// ---------------------------------------------------------------------------

export function isAskQuestion(m: PrismMessage): m is AskQuestionMessage {
  return m.type === 'ASK_QUESTION';
}

export function isGetSuggestedQuestions(
  m: PrismMessage,
): m is GetSuggestedQuestionsMessage {
  return m.type === 'GET_SUGGESTED_QUESTIONS';
}

export function isGenerateQuiz(m: PrismMessage): m is GenerateQuizMessage {
  return m.type === 'GENERATE_QUIZ';
}

export function isStreamChunk(m: PrismMessage): m is StreamChunkMessage {
  return m.type === 'STREAM_CHUNK';
}

export function isStreamDone(m: PrismMessage): m is StreamDoneMessage {
  return m.type === 'STREAM_DONE';
}

export function isStreamError(m: PrismMessage): m is StreamErrorMessage {
  return m.type === 'STREAM_ERROR';
}

/** Top-level guard — narrows an unknown value to PrismMessage. */
export function isPrismMessage(m: unknown): m is PrismMessage {
  if (typeof m !== 'object' || m === null) return false;
  const type = (m as Record<string, unknown>)['type'];
  return (
    type === 'ASK_QUESTION' ||
    type === 'GET_SUGGESTED_QUESTIONS' ||
    type === 'GENERATE_QUIZ' ||
    type === 'STREAM_CHUNK' ||
    type === 'STREAM_DONE' ||
    type === 'STREAM_ERROR'
  );
}

// ---------------------------------------------------------------------------
// Request / response helpers
// ---------------------------------------------------------------------------

/** Generates a simple unique request ID. */
export function newRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Builds a STREAM_CHUNK message. */
export function streamChunk(requestId: string, delta: string): StreamChunkMessage {
  return { type: 'STREAM_CHUNK', requestId, delta };
}

/** Builds a STREAM_DONE message. */
export function streamDone(requestId: string): StreamDoneMessage {
  return { type: 'STREAM_DONE', requestId };
}

/** Builds a STREAM_ERROR message. */
export function streamError(requestId: string, error: string): StreamErrorMessage {
  return { type: 'STREAM_ERROR', requestId, error };
}
