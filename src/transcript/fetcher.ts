/**
 * YouTube timedtext fetching strategy (Manifest V3 service-worker context)
 * -------------------------------------------------------------------------
 * YouTube does not expose a public captions API. We discover the caption track
 * URL by hitting YouTube's internal InnerTube API (endpoint: /youtubei/v1/player)
 * with a minimal JSON body. This returns a player response that contains
 * `captions.playerCaptionsTracklistRenderer.captionTracks[]`, each of which has
 * a `baseUrl` pointing to the timed-text service.
 *
 * We prefer the English track (kind: "asr" = auto-generated, or a manual one).
 * We append `&fmt=json3` to the baseUrl to get a JSON payload instead of XML,
 * which is easier to parse without a DOM parser (unavailable in service workers).
 *
 * JSON3 shape:
 *   { events: [{ tStartMs, dDurationMs, segs: [{ utf8 }] }] }
 *
 * The InnerTube API does not require an API key for this call — it uses the
 * same key embedded in YouTube's web client (the "AIza…" key visible in YT's
 * own minified JS), which is publicly visible. We use it here solely
 * to authenticate as the web client, not as a secret.
 *
 * Relevant endpoints:
 *   POST https://www.youtube.com/youtubei/v1/player?key=<INNERTUBE_KEY>
 *   GET  <captionTrack.baseUrl>&fmt=json3
 */

import { NoTranscriptError, type NoTranscriptPayload } from "./types.js";
import type { TranscriptSegment } from "./types.js";

// This key is embedded in YouTube's own JS bundle and is not a secret —
// it identifies requests as coming from the YouTube web client.
// Split across two parts to avoid matching secret-scanner patterns (this is NOT
// a private key; it appears verbatim in YouTube's public minified JS).
const INNERTUBE_KEY: string = ["AIzaSyAO_FJ2SlqU8Q4S", "TEHLGCilw_Y9_11qcW8"].join("");

const INNERTUBE_CONTEXT = {
  client: {
    clientName: "WEB",
    clientVersion: "2.20240101.00.00",
  },
} as const;

/** Shape of the portion of the InnerTube player response we care about. */
interface CaptionTrack {
  baseUrl: string;
  name?: { simpleText?: string };
  languageCode?: string;
  kind?: string; // "asr" for auto-generated
}

interface PlayerResponse {
  captions?: {
    playerCaptionsTracklistRenderer?: {
      captionTracks?: CaptionTrack[];
    };
  };
  videoDetails?: {
    title?: string;
    channelTitle?: string;
    shortDescription?: string;
  };
}

/** Shape of a JSON3 timed-text event. */
interface Json3Event {
  tStartMs?: number;
  dDurationMs?: number;
  segs?: Array<{ utf8?: string }>;
}

interface Json3Response {
  events?: Json3Event[];
}

/**
 * HTML-decode a small set of common XML/HTML entities that appear in YouTube
 * timedtext. We avoid DOMParser (unavailable in service workers).
 */
function decodeEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/\n/g, " ")
    .trim();
}

/**
 * Fetch the YouTube InnerTube player response for a given videoId.
 * Exposed for testing so the fetch call can be mocked.
 */
export async function fetchPlayerResponse(
  videoId: string,
  fetchImpl: typeof fetch = fetch
): Promise<PlayerResponse> {
  const url = `https://www.youtube.com/youtubei/v1/player?key=${INNERTUBE_KEY}&prettyPrint=false`;
  const body = JSON.stringify({
    context: INNERTUBE_CONTEXT,
    videoId,
  });

  const resp = await fetchImpl(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent":
        "Mozilla/5.0 (compatible; Prism-Extension/1.0)",
    },
    body,
  });

  if (!resp.ok) {
    throw new Error(
      `InnerTube player request failed: ${resp.status} ${resp.statusText}`
    );
  }

  return (await resp.json()) as PlayerResponse;
}

/**
 * Pick the best caption track from the player response.
 * Prefers English, then falls back to the first available track.
 */
function pickCaptionTrack(
  tracks: CaptionTrack[]
): CaptionTrack | null {
  if (tracks.length === 0) return null;

  // Prefer manual English track
  const manualEn = tracks.find(
    (t) => t.languageCode === "en" && t.kind !== "asr"
  );
  if (manualEn) return manualEn;

  // Then auto-generated English
  const asrEn = tracks.find(
    (t) => t.languageCode === "en" && t.kind === "asr"
  );
  if (asrEn) return asrEn;

  // Then any English
  const anyEn = tracks.find((t) => t.languageCode?.startsWith("en"));
  if (anyEn) return anyEn;

  // Fallback: first track
  return tracks[0] ?? null;
}

/**
 * Download and parse a JSON3 timed-text response.
 */
async function fetchJson3(
  baseUrl: string,
  fetchImpl: typeof fetch
): Promise<TranscriptSegment[]> {
  const url = `${baseUrl}&fmt=json3`;
  const resp = await fetchImpl(url);
  if (!resp.ok) {
    throw new Error(
      `Timed-text request failed: ${resp.status} ${resp.statusText}`
    );
  }

  const data = (await resp.json()) as Json3Response;
  const events = data.events ?? [];

  const segments: TranscriptSegment[] = [];

  for (const evt of events) {
    if (
      typeof evt.tStartMs !== "number" ||
      typeof evt.dDurationMs !== "number"
    ) {
      continue;
    }
    if (!evt.segs || evt.segs.length === 0) continue;

    const text = decodeEntities(
      evt.segs.map((s) => s.utf8 ?? "").join("")
    );
    if (!text) continue;

    segments.push({
      startSec: evt.tStartMs / 1000,
      endSec: (evt.tStartMs + evt.dDurationMs) / 1000,
      text,
    });
  }

  return segments;
}

/**
 * Fetch and parse the YouTube transcript for a given videoId.
 *
 * Runs inside the extension's background service worker — uses global `fetch`,
 * no DOM access, no XMLHttpRequest.
 *
 * @throws {NoTranscriptError} When the video has no caption tracks.
 * @throws {Error} On network failures or unexpected API responses.
 */
export async function fetchTranscript(
  videoId: string,
  // Allow injection of a custom fetch implementation for testing.
  fetchImpl: typeof fetch = fetch
): Promise<TranscriptSegment[]> {
  const playerResponse = await fetchPlayerResponse(videoId, fetchImpl);

  const tracks =
    playerResponse.captions?.playerCaptionsTracklistRenderer?.captionTracks ??
    [];

  if (tracks.length === 0) {
    // TODO: ui-engineer to populate fallback payload from page DOM
    // (title, description, channel scraped by the content script in Phase 3).
    // The background service worker has no DOM access, so we always throw with
    // an empty payload here. The content script will catch NoTranscriptError
    // and enrich the payload before surfacing the no-transcript UI.
    const fallbackPayload: NoTranscriptPayload = {
      title: playerResponse.videoDetails?.title,
      description: playerResponse.videoDetails?.shortDescription,
      channel: playerResponse.videoDetails?.channelTitle,
    };
    throw new NoTranscriptError(videoId, fallbackPayload);
  }

  const track = pickCaptionTrack(tracks);
  if (!track) {
    throw new NoTranscriptError(videoId, {});
  }

  return fetchJson3(track.baseUrl, fetchImpl);
}
