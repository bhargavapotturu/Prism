/**
 * Prism — Prompt builders.
 *
 * Each builder returns a string suitable for passing as the user prompt to
 * the LLM. Transcript context is injected separately by the client (it may
 * live in a cached-content handle) — but for safety the builders also accept
 * `transcriptText` so they can inline it when caching is unavailable.
 */

import type { NoTranscriptPayload } from "../transcript/types.js";

// ---------------------------------------------------------------------------
// buildAnswerPrompt
// ---------------------------------------------------------------------------

export interface BuildAnswerPromptArgs {
  /** Formatted transcript ("[mm:ss] line" lines), or null if unavailable. */
  transcriptText: string | null;
  /** The user's question. */
  question: string;
  /** Whether to suppress info from past the current playhead. */
  spoilerSafe: boolean;
  /** Whether the request also carries an image frame. */
  hasImage: boolean;
  /** Optional fallback metadata when transcriptText is null. */
  fallback?: NoTranscriptPayload;
}

export function buildAnswerPrompt(args: BuildAnswerPromptArgs): string {
  const { transcriptText, question, spoilerSafe, hasImage, fallback } = args;

  const rules = [
    "Respond in 120 words or fewer.",
    "Use plain Markdown (no HTML).",
    "Be direct and concrete.",
  ];

  if (transcriptText) {
    rules.push(
      "Ground your answer in the transcript above. " +
        "Cite at least one timestamp in [mm:ss] format (use the format from the transcript) for any factual claim."
    );
  } else {
    rules.push(
      "No transcript is available for this video. " +
        "Say so up front, then answer briefly using only the title/description/channel metadata below. Do not invent timestamps."
    );
  }

  if (spoilerSafe) {
    rules.push(
      "Spoiler-safe mode: do NOT reveal anything that happens later in the video than the provided transcript window."
    );
  }
  if (hasImage) {
    rules.push(
      "An image of the current video frame is attached — use it as additional visual context."
    );
  }

  const parts: string[] = [];
  if (transcriptText) {
    parts.push("TRANSCRIPT:\n" + transcriptText);
  } else if (fallback) {
    const meta: string[] = [];
    if (fallback.title) meta.push(`Title: ${fallback.title}`);
    if (fallback.channel) meta.push(`Channel: ${fallback.channel}`);
    if (fallback.description) meta.push(`Description: ${fallback.description}`);
    if (meta.length > 0) {
      parts.push("VIDEO METADATA (no transcript):\n" + meta.join("\n"));
    } else {
      parts.push("VIDEO METADATA (no transcript): unavailable.");
    }
  }

  parts.push("RULES:\n- " + rules.join("\n- "));
  parts.push("QUESTION:\n" + question);

  return parts.join("\n\n");
}

// ---------------------------------------------------------------------------
// buildSuggestedQuestionsPrompt
// ---------------------------------------------------------------------------

export interface BuildSuggestedQuestionsPromptArgs {
  transcriptText: string | null;
  fallback?: NoTranscriptPayload;
}

export function buildSuggestedQuestionsPrompt(
  args: BuildSuggestedQuestionsPromptArgs
): string {
  const { transcriptText, fallback } = args;

  const context = transcriptText
    ? "TRANSCRIPT:\n" + transcriptText
    : "VIDEO METADATA (no transcript):\n" +
      [
        fallback?.title && `Title: ${fallback.title}`,
        fallback?.channel && `Channel: ${fallback.channel}`,
        fallback?.description && `Description: ${fallback.description}`,
      ]
        .filter(Boolean)
        .join("\n");

  return (
    context +
    "\n\n" +
    "Generate 3–5 short, interesting questions a viewer might ask about this video.\n" +
    "Output ONLY a raw JSON array of strings, no prose, no code fences. " +
    'Example: ["What is X?", "Why does Y happen?"]'
  );
}

// ---------------------------------------------------------------------------
// buildQuizPrompt
// ---------------------------------------------------------------------------

export interface BuildQuizPromptArgs {
  transcriptText: string | null;
  fallback?: NoTranscriptPayload;
}

export function buildQuizPrompt(args: BuildQuizPromptArgs): string {
  const { transcriptText, fallback } = args;

  const context = transcriptText
    ? "TRANSCRIPT:\n" + transcriptText
    : "VIDEO METADATA (no transcript):\n" +
      [
        fallback?.title && `Title: ${fallback.title}`,
        fallback?.channel && `Channel: ${fallback.channel}`,
        fallback?.description && `Description: ${fallback.description}`,
      ]
        .filter(Boolean)
        .join("\n");

  return (
    context +
    "\n\n" +
    "Generate exactly 5 multiple-choice quiz questions about the content above.\n" +
    "Each question must have 4 choices, exactly one correct answer, and a [mm:ss] citation pointing to where the answer is supported in the transcript.\n" +
    "Output ONLY a raw JSON object matching this shape (no prose, no code fences):\n" +
    '{"questions":[{"q":"…","choices":["a","b","c","d"],"correctIndex":0,"citation":"[mm:ss]"}]}'
  );
}

// ---------------------------------------------------------------------------
// parseJsonFromModel
// ---------------------------------------------------------------------------

/**
 * Strip markdown code fences a model may have added and parse the inner JSON.
 * Throws if no JSON could be recovered.
 */
export function parseJsonFromModel(text: string): unknown {
  const trimmed = text.trim();
  // Match ```json … ``` or ``` … ``` fences (case-insensitive language tag).
  const fence = /^```(?:[a-zA-Z0-9]+)?\s*\n?([\s\S]*?)\n?```$/;
  const m = trimmed.match(fence);
  const candidate = m && m[1] !== undefined ? m[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch (err) {
    throw new Error(
      `parseJsonFromModel: could not parse JSON from model output. ` +
        `First 80 chars: ${candidate.slice(0, 80)}`
    );
  }
}
