/**
 * Smoke test for fetchTranscript against a real YouTube video.
 *
 * NOT run by vitest — this is a one-off manual test intended to verify
 * live network behavior. Run it with:
 *
 *   npx tsx tests/transcript/smoke.ts [videoId]
 *
 * Default videoId: dQw4w9WgXcQ (Rick Astley – Never Gonna Give You Up)
 * which has reliable auto-generated English captions.
 *
 * IMPORTANT: Do not commit any output from this script.
 * Network access must be available for it to succeed.
 */

import { fetchTranscript } from "../../src/transcript/fetcher.js";
import { formatForPrompt, getTranscriptUpTo } from "../../src/transcript/utils.js";
import { NoTranscriptError } from "../../src/transcript/types.js";

const videoId = process.argv[2] ?? "dQw4w9WgXcQ";
const PREVIEW_LINES = 10;

console.log(`=== Prism transcript smoke test ===`);
console.log(`Video ID: ${videoId}`);
console.log(`Fetching transcript...`);

try {
  const segments = await fetchTranscript(videoId);
  console.log(`\nFetched ${segments.length} segments.`);

  // Show first PREVIEW_LINES segments formatted for the prompt.
  const preview = segments.slice(0, PREVIEW_LINES);
  const formatted = formatForPrompt(preview);
  console.log(`\nFirst ${PREVIEW_LINES} segments (formatForPrompt):\n`);
  console.log(formatted);

  // Spoiler-safe demo: segments up to 30 s.
  const upTo30 = getTranscriptUpTo(segments, 30);
  console.log(`\nSegments with startSec <= 30: ${upTo30.length}`);
} catch (err) {
  if (err instanceof NoTranscriptError) {
    console.error(`\nNo transcript available.`);
    console.error(`  message : ${err.message}`);
    console.error(`  payload :`, err.payload);
    process.exit(1);
  }
  throw err;
}
