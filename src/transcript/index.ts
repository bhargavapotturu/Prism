/**
 * Public surface of the transcript module.
 *
 * Consumed by:
 *  - llm-client  : passes formatForPrompt() output as context in the LLM prompt
 *  - ui-engineer : catches NoTranscriptError and surfaces the fallback UI
 *  - background router: orchestrates fetchTranscript() calls
 */
export { fetchTranscript } from "./fetcher.js";
export { getTranscriptUpTo, formatForPrompt } from "./utils.js";
export { NoTranscriptError } from "./types.js";
export type { TranscriptSegment, NoTranscriptPayload } from "./types.js";
