/**
 * Prism — Gemini LLM client.
 *
 * Uses `@google/generative-ai`. Wraps:
 *  - text + multimodal (inlineData) prompts
 *  - streaming via `generateContentStream`
 *  - per-videoId context caching via `GoogleAICacheManager` (server subpath).
 *
 * Cached-content semantics assumed (SDK v0.21+):
 *   const cache = await new GoogleAICacheManager(key).create({
 *     model: 'models/gemini-1.5-flash',
 *     contents: [...],
 *     ttlSeconds: 3600,
 *   });
 *   const model = genAI.getGenerativeModelFromCachedContent(cache);
 * If the SDK doesn't support these we gracefully fall back to inlining
 * the transcript on every call.
 *
 * NOTE: The Gemini cached-content API enforces a minimum context-token
 * threshold; for short transcripts the create() call fails. We treat ANY
 * cache-create failure as a soft-degrade to inline mode.
 */

import {
  GoogleGenerativeAI,
  type GenerativeModel,
  type Part,
} from "@google/generative-ai";
import {
  GoogleAICacheManager,
  type CachedContent,
} from "@google/generative-ai/server";
import type { AskArgs, ImagePart, LLMClient } from "./types.js";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DEFAULT_MODEL = "gemini-1.5-flash";
const CACHE_TTL_SECONDS = 3600;
const API_KEY_STORAGE_KEY = "geminiApiKey";

// ---------------------------------------------------------------------------
// API key helper
// ---------------------------------------------------------------------------

/** Read the Gemini API key from chrome.storage.sync. Throws if missing. */
export async function getApiKey(): Promise<string> {
  // chrome.storage may be unavailable in tests/node — caller should mock.
  if (
    typeof chrome === "undefined" ||
    !chrome.storage ||
    !chrome.storage.sync
  ) {
    throw new Error(
      "Gemini API key unavailable: chrome.storage.sync is not accessible"
    );
  }
  const result = await chrome.storage.sync.get(API_KEY_STORAGE_KEY);
  const key = result[API_KEY_STORAGE_KEY];
  if (typeof key !== "string" || key.length === 0) {
    throw new Error(
      "Gemini API key not set. Open the Prism options page and paste your key."
    );
  }
  return key;
}

// ---------------------------------------------------------------------------
// data-URL parsing
// ---------------------------------------------------------------------------

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const m = dataUrl.match(/^data:([^;,]+)(?:;[^,]*)?,(.*)$/);
  if (!m || !m[1] || m[2] === undefined) {
    throw new Error("invalid image data URL");
  }
  const mimeType = m[1];
  // Strip any "base64" param prefix marker; SDK expects raw base64.
  const data = m[2];
  return { mimeType, data };
}

// ---------------------------------------------------------------------------
// GeminiClient
// ---------------------------------------------------------------------------

export interface GeminiClientOptions {
  /** Model name; defaults to "gemini-1.5-flash". */
  model?: string;
  /** Cache TTL in seconds; defaults to 3600. */
  cacheTtlSeconds?: number;
}

interface CacheEntry {
  cachedContent: CachedContent;
  expiresAt: number;
}

export class GeminiClient implements LLMClient {
  private readonly modelName: string;
  private readonly ttlSeconds: number;
  /** Map of videoId → cached content handle (per-process). */
  private readonly caches = new Map<string, CacheEntry>();

  constructor(opts: GeminiClientOptions = {}) {
    this.modelName = opts.model ?? DEFAULT_MODEL;
    this.ttlSeconds = opts.cacheTtlSeconds ?? CACHE_TTL_SECONDS;
  }

  async *ask(args: AskArgs): AsyncIterable<string> {
    const apiKey = await getApiKey();
    const genAI = new GoogleGenerativeAI(apiKey);

    // Build the per-call parts (user prompt + optional image).
    const parts: Part[] = [{ text: args.prompt }];
    if (args.imagePart) {
      parts.push(toInlineData(args.imagePart));
    }

    const model = await this.getModel(genAI, apiKey, args);

    const result = await model.generateContentStream({
      contents: [{ role: "user", parts }],
    });

    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) yield text;
    }
  }

  async invalidate(videoId: string): Promise<void> {
    this.caches.delete(videoId);
  }

  // -----------------------------------------------------------------------
  // private
  // -----------------------------------------------------------------------

  /**
   * Return a GenerativeModel — using a cached-content handle if we can
   * create/reuse one, otherwise a plain model that gets the transcript
   * inlined as a systemInstruction.
   */
  private async getModel(
    genAI: GoogleGenerativeAI,
    apiKey: string,
    args: AskArgs
  ): Promise<GenerativeModel> {
    const { videoId, transcriptText } = args;

    if (transcriptText) {
      const cached = await this.getOrCreateCache(apiKey, videoId, transcriptText);
      if (cached) {
        return genAI.getGenerativeModelFromCachedContent(cached);
      }
      // Fallback: inline transcript as systemInstruction.
      return genAI.getGenerativeModel({
        model: this.modelName,
        systemInstruction: `Transcript context for the video:\n${transcriptText}`,
      });
    }

    // No transcript — bare model; the prompt itself carries fallback meta.
    return genAI.getGenerativeModel({ model: this.modelName });
  }

  private async getOrCreateCache(
    apiKey: string,
    videoId: string,
    transcriptText: string
  ): Promise<CachedContent | null> {
    const now = Date.now();
    const existing = this.caches.get(videoId);
    if (existing && existing.expiresAt > now) {
      return existing.cachedContent;
    }
    if (existing) this.caches.delete(videoId);

    try {
      const cm = new GoogleAICacheManager(apiKey);
      const cachedContent = await cm.create({
        model: `models/${this.modelName}`,
        ttlSeconds: this.ttlSeconds,
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  "Transcript context for the video (used to ground answers):\n" +
                  transcriptText,
              },
            ],
          },
        ],
      });
      this.caches.set(videoId, {
        cachedContent,
        // Refresh slightly before TTL to avoid edge expiration.
        expiresAt: now + (this.ttlSeconds - 60) * 1000,
      });
      return cachedContent;
    } catch (err) {
      // Most common cause: transcript shorter than the API's min-cache size.
      // Soft-degrade — caller will inline the transcript instead.
      console.warn(
        "[Prism] Gemini cached-content unavailable, falling back to inline:",
        err instanceof Error ? err.message : err
      );
      return null;
    }
  }
}

function toInlineData(image: ImagePart): Part {
  const { mimeType, data } = parseDataUrl(image.dataUrl);
  return { inlineData: { mimeType, data } };
}
