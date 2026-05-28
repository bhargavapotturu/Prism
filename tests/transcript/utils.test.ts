import { describe, expect, it } from "vitest";
import { getTranscriptUpTo, formatForPrompt } from "../../src/transcript/utils.js";
import type { TranscriptSegment } from "../../src/transcript/types.js";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const SEGMENTS: TranscriptSegment[] = [
  { startSec: 0, endSec: 3, text: "hi" },
  { startSec: 3, endSec: 6, text: "there" },
  { startSec: 83, endSec: 87, text: "world" },
  { startSec: 123, endSec: 124.5, text: "hello" },
  { startSec: 605, endSec: 607, text: "ten minutes five" },
  { startSec: 3600, endSec: 3602, text: "one hour" },
];

// ---------------------------------------------------------------------------
// getTranscriptUpTo
// ---------------------------------------------------------------------------

describe("getTranscriptUpTo", () => {
  it("returns empty array for empty transcript", () => {
    expect(getTranscriptUpTo([], 100)).toEqual([]);
  });

  it("returns empty array when playhead is before all segments", () => {
    expect(getTranscriptUpTo(SEGMENTS, -1)).toEqual([]);
  });

  it("returns all segments when playhead is after all of them", () => {
    expect(getTranscriptUpTo(SEGMENTS, 9999)).toEqual(SEGMENTS);
  });

  it("includes a segment whose startSec equals playheadSec exactly", () => {
    const result = getTranscriptUpTo(SEGMENTS, 83);
    expect(result.map((s) => s.startSec)).toContain(83);
  });

  it("excludes a segment whose startSec is just above playheadSec", () => {
    const result = getTranscriptUpTo(SEGMENTS, 82.9);
    expect(result.map((s) => s.startSec)).not.toContain(83);
  });

  it("returns only segments up to a midpoint", () => {
    const result = getTranscriptUpTo(SEGMENTS, 10);
    expect(result).toHaveLength(2);
    expect(result[0].text).toBe("hi");
    expect(result[1].text).toBe("there");
  });

  it("does not mutate the original array", () => {
    const original = [...SEGMENTS];
    getTranscriptUpTo(SEGMENTS, 50);
    expect(SEGMENTS).toEqual(original);
  });
});

// ---------------------------------------------------------------------------
// formatForPrompt
// ---------------------------------------------------------------------------

describe("formatForPrompt", () => {
  it("returns empty string for empty transcript", () => {
    expect(formatForPrompt([])).toBe("");
  });

  it("formats the first segment as [00:00]", () => {
    const result = formatForPrompt([{ startSec: 0, endSec: 3, text: "hi" }]);
    expect(result).toBe("[00:00] hi");
  });

  it("formats 83 seconds as [01:23]", () => {
    const result = formatForPrompt([
      { startSec: 83, endSec: 87, text: "hello" },
    ]);
    expect(result).toBe("[01:23] hello");
  });

  it("formats 605 seconds as [10:05]", () => {
    const result = formatForPrompt([
      { startSec: 605, endSec: 607, text: "world" },
    ]);
    expect(result).toBe("[10:05] world");
  });

  it("formats segments exceeding one hour using folded minutes (e.g. [60:00])", () => {
    // Design choice: hours are folded into minutes. 3600 s → [60:00].
    // This matches the format expected by llm-client for citation references.
    const result = formatForPrompt([
      { startSec: 3600, endSec: 3602, text: "x" },
    ]);
    expect(result).toBe("[60:00] x");
  });

  it("joins multiple segments with newlines", () => {
    const result = formatForPrompt([
      { startSec: 0, endSec: 3, text: "hi" },
      { startSec: 83, endSec: 87, text: "hello" },
      { startSec: 605, endSec: 607, text: "world" },
    ]);
    expect(result).toBe("[00:00] hi\n[01:23] hello\n[10:05] world");
  });

  it("floors fractional seconds for formatting", () => {
    const result = formatForPrompt([
      { startSec: 83.9, endSec: 87, text: "approx" },
    ]);
    expect(result).toBe("[01:23] approx");
  });
});
