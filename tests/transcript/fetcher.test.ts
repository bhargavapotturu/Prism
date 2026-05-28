import { describe, expect, it, vi } from "vitest";
import { fetchTranscript, fetchPlayerResponse } from "../../src/transcript/fetcher.js";
import { NoTranscriptError } from "../../src/transcript/types.js";
import type { TranscriptSegment } from "../../src/transcript/types.js";

// ---------------------------------------------------------------------------
// Fixtures (loaded as JSON — vitest supports JSON imports)
// ---------------------------------------------------------------------------

import playerResponseWithCaptions from "./fixtures/playerResponseWithCaptions.json";
import playerResponseNoCaptions from "./fixtures/playerResponseNoCaptions.json";
import timedtextJson3 from "./fixtures/timedtextJson3.json";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Build a minimal mock `fetch` that returns different responses based on URL.
 * The first call (to InnerTube) returns the playerResponse fixture;
 * the second call (to the timedtext baseUrl) returns the JSON3 fixture.
 */
function makeMockFetch(
  playerResponse: unknown,
  timedtextResponse: unknown
): typeof fetch {
  let callCount = 0;
  return vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
    callCount++;
    const body = callCount === 1 ? playerResponse : timedtextResponse;
    return {
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => body,
    } as Response;
  }) as unknown as typeof fetch;
}

/** Build a mock fetch that always returns a non-ok response. */
function makeFailingFetch(status = 500, statusText = "Internal Server Error"): typeof fetch {
  return vi.fn(async () => ({
    ok: false,
    status,
    statusText,
    json: async () => ({}),
  })) as unknown as typeof fetch;
}

/** Build a mock fetch that throws a network error. */
function makeNetworkErrorFetch(): typeof fetch {
  return vi.fn(async () => {
    throw new TypeError("Failed to fetch");
  }) as unknown as typeof fetch;
}

// ---------------------------------------------------------------------------
// fetchPlayerResponse
// ---------------------------------------------------------------------------

describe("fetchPlayerResponse", () => {
  it("returns the parsed player response on success", async () => {
    const mockFetch = makeMockFetch(playerResponseWithCaptions, null);
    const result = await fetchPlayerResponse("dQw4w9WgXcQ", mockFetch);
    expect(result.captions?.playerCaptionsTracklistRenderer?.captionTracks).toHaveLength(1);
    expect(result.videoDetails?.title).toBe(
      "Rick Astley - Never Gonna Give You Up (Official Music Video)"
    );
  });

  it("throws when the InnerTube request fails with a non-ok status", async () => {
    const mockFetch = makeFailingFetch(403, "Forbidden");
    await expect(fetchPlayerResponse("badId", mockFetch)).rejects.toThrow(
      "InnerTube player request failed: 403 Forbidden"
    );
  });

  it("propagates network errors as-is", async () => {
    const mockFetch = makeNetworkErrorFetch();
    await expect(fetchPlayerResponse("anyId", mockFetch)).rejects.toThrow(
      "Failed to fetch"
    );
  });
});

// ---------------------------------------------------------------------------
// fetchTranscript — happy path
// ---------------------------------------------------------------------------

describe("fetchTranscript (happy path)", () => {
  it("returns TranscriptSegment[] from a JSON3 timed-text response", async () => {
    const mockFetch = makeMockFetch(playerResponseWithCaptions, timedtextJson3);
    const segments = await fetchTranscript("dQw4w9WgXcQ", mockFetch);

    // The JSON3 fixture has 6 events, all with non-empty segs.
    expect(segments.length).toBeGreaterThan(0);

    // Each segment has the expected shape.
    for (const seg of segments) {
      expect(typeof seg.startSec).toBe("number");
      expect(typeof seg.endSec).toBe("number");
      expect(typeof seg.text).toBe("string");
      expect(seg.text.length).toBeGreaterThan(0);
    }
  });

  it("correctly converts milliseconds to seconds", async () => {
    const mockFetch = makeMockFetch(playerResponseWithCaptions, timedtextJson3);
    const segments = await fetchTranscript("dQw4w9WgXcQ", mockFetch);

    // First event: tStartMs=0, dDurationMs=3000 → startSec=0, endSec=3
    const first = segments[0] as TranscriptSegment | undefined;
    expect(first?.startSec).toBe(0);
    expect(first?.endSec).toBe(3);
  });

  it("decodes HTML entities in segment text", async () => {
    const mockFetch = makeMockFetch(playerResponseWithCaptions, timedtextJson3);
    const segments = await fetchTranscript("dQw4w9WgXcQ", mockFetch);

    // The fixture contains `&amp;` and `&#39;` in one event.
    const decoded = segments.find((s) => s.text.includes("&") || s.text.includes("'"));
    expect(decoded).toBeDefined();
    expect(decoded?.text).toContain("&");
    expect(decoded?.text).not.toContain("&amp;");
  });

  it("concatenates multiple seg tokens within one event", async () => {
    const mockFetch = makeMockFetch(playerResponseWithCaptions, timedtextJson3);
    const segments = await fetchTranscript("dQw4w9WgXcQ", mockFetch);

    // The fixture has an event with two segs: "Never gonna run around" + " and desert you"
    const joined = segments.find((s) => s.text.includes("and desert you"));
    expect(joined).toBeDefined();
    expect(joined?.text).toMatch(/Never gonna run around/);
  });
});

// ---------------------------------------------------------------------------
// fetchTranscript — no-captions path
// ---------------------------------------------------------------------------

describe("fetchTranscript (no captions)", () => {
  it("throws NoTranscriptError when captionTracks is empty", async () => {
    const mockFetch = makeMockFetch(playerResponseNoCaptions, null);
    await expect(fetchTranscript("abc123", mockFetch)).rejects.toThrow(
      NoTranscriptError
    );
  });

  it("NoTranscriptError carries a descriptive message", async () => {
    const mockFetch = makeMockFetch(playerResponseNoCaptions, null);
    try {
      await fetchTranscript("abc123", mockFetch);
      expect.fail("Should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(NoTranscriptError);
      const e = err as NoTranscriptError;
      expect(e.message).toContain("abc123");
      expect(e.name).toBe("NoTranscriptError");
    }
  });

  it("NoTranscriptError payload includes video details when available from player response", async () => {
    const mockFetch = makeMockFetch(playerResponseNoCaptions, null);
    try {
      await fetchTranscript("abc123", mockFetch);
      expect.fail("Should have thrown");
    } catch (err) {
      const e = err as NoTranscriptError;
      // The no-captions fixture includes videoDetails, so payload should be populated.
      expect(e.payload.title).toBe("A video with no captions");
      expect(e.payload.channel).toBe("SomeChannel");
    }
  });

  it("throws NoTranscriptError when captions object is entirely absent", async () => {
    const mockFetch: typeof fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      statusText: "OK",
      json: async () => ({ videoDetails: { videoId: "noCapId" } }),
    })) as unknown as typeof fetch;

    await expect(fetchTranscript("noCapId", mockFetch)).rejects.toThrow(
      NoTranscriptError
    );
  });
});

// ---------------------------------------------------------------------------
// fetchTranscript — network failure
// ---------------------------------------------------------------------------

describe("fetchTranscript (network failure)", () => {
  it("propagates network errors thrown by fetch (TypeError)", async () => {
    const mockFetch = makeNetworkErrorFetch();
    await expect(fetchTranscript("anyId", mockFetch)).rejects.toThrow(TypeError);
    await expect(fetchTranscript("anyId", mockFetch)).rejects.toThrow(
      "Failed to fetch"
    );
  });

  it("throws when the InnerTube endpoint returns a non-ok HTTP status", async () => {
    const mockFetch = makeFailingFetch(429, "Too Many Requests");
    await expect(fetchTranscript("anyId", mockFetch)).rejects.toThrow(
      "InnerTube player request failed: 429 Too Many Requests"
    );
  });

  it("throws when the timed-text endpoint returns a non-ok HTTP status", async () => {
    // First call (InnerTube) succeeds; second call (timedtext) fails.
    let callCount = 0;
    const mockFetch: typeof fetch = vi.fn(async () => {
      callCount++;
      if (callCount === 1) {
        return {
          ok: true,
          status: 200,
          statusText: "OK",
          json: async () => playerResponseWithCaptions,
        } as Response;
      }
      return {
        ok: false,
        status: 403,
        statusText: "Forbidden",
        json: async () => ({}),
      } as Response;
    }) as unknown as typeof fetch;

    await expect(fetchTranscript("dQw4w9WgXcQ", mockFetch)).rejects.toThrow(
      "Timed-text request failed: 403 Forbidden"
    );
  });
});
