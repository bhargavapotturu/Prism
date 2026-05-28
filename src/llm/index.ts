/**
 * Public surface of the LLM module.
 *
 * Consumed by:
 *  - background router : streams responses to the content script
 *  - ui-engineer       : may parse JSON outputs via parseJsonFromModel
 */
export { GeminiClient, getApiKey } from "./gemini.js";
export type { GeminiClientOptions } from "./gemini.js";
export type { LLMClient, AskArgs, ImagePart } from "./types.js";
export {
  buildAnswerPrompt,
  buildSuggestedQuestionsPrompt,
  buildQuizPrompt,
  parseJsonFromModel,
} from "./prompts.js";
export type {
  BuildAnswerPromptArgs,
  BuildSuggestedQuestionsPromptArgs,
  BuildQuizPromptArgs,
} from "./prompts.js";
