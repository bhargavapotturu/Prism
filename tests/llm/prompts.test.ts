import { describe, expect, it } from "vitest";
import {
  buildAnswerPrompt,
  buildSuggestedQuestionsPrompt,
  buildQuizPrompt,
  parseJsonFromModel,
} from "../../src/llm/prompts.js";

const TRANSCRIPT = "[00:00] hello\n[00:05] world";

describe("buildAnswerPrompt", () => {
  it("includes transcript, citation cue, word cap, and question", () => {
    const p = buildAnswerPrompt({
      transcriptText: TRANSCRIPT,
      question: "What is said?",
      spoilerSafe: false,
      hasImage: false,
    });
    expect(p).toContain(TRANSCRIPT);
    expect(p).toContain("[mm:ss]");
    expect(p).toMatch(/120 words/);
    expect(p).toContain("What is said?");
    expect(p).toMatch(/Markdown/i);
  });

  it("notes spoiler-safe when enabled", () => {
    const p = buildAnswerPrompt({
      transcriptText: TRANSCRIPT,
      question: "q",
      spoilerSafe: true,
      hasImage: false,
    });
    expect(p).toMatch(/spoiler/i);
  });

  it("notes image attachment when hasImage", () => {
    const p = buildAnswerPrompt({
      transcriptText: TRANSCRIPT,
      question: "q",
      spoilerSafe: false,
      hasImage: true,
    });
    expect(p).toMatch(/image/i);
  });

  it("falls back to metadata when no transcript", () => {
    const p = buildAnswerPrompt({
      transcriptText: null,
      question: "q",
      spoilerSafe: false,
      hasImage: false,
      fallback: { title: "T", channel: "C", description: "D" },
    });
    expect(p).toContain("Title: T");
    expect(p).toContain("Channel: C");
    expect(p).toContain("Description: D");
    expect(p).toMatch(/No transcript/i);
  });
});

describe("buildSuggestedQuestionsPrompt", () => {
  it("asks for a JSON array of 3-5 questions", () => {
    const p = buildSuggestedQuestionsPrompt({ transcriptText: TRANSCRIPT });
    expect(p).toContain(TRANSCRIPT);
    expect(p).toMatch(/JSON array/i);
    expect(p).toMatch(/3.{0,3}5/);
  });
});

describe("buildQuizPrompt", () => {
  it("asks for 5 questions in a JSON object shape with citation", () => {
    const p = buildQuizPrompt({ transcriptText: TRANSCRIPT });
    expect(p).toContain(TRANSCRIPT);
    expect(p).toMatch(/5/);
    expect(p).toContain('"questions"');
    expect(p).toContain('"choices"');
    expect(p).toContain('"correctIndex"');
    expect(p).toContain('"citation"');
  });
});

describe("parseJsonFromModel", () => {
  it("parses bare JSON object", () => {
    expect(parseJsonFromModel('{"a":1}')).toEqual({ a: 1 });
  });

  it("parses bare JSON array", () => {
    expect(parseJsonFromModel('["x","y"]')).toEqual(["x", "y"]);
  });

  it("strips ```json fences", () => {
    expect(parseJsonFromModel('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  it("strips plain ``` fences", () => {
    expect(parseJsonFromModel('```\n[1,2,3]\n```')).toEqual([1, 2, 3]);
  });

  it("trims whitespace around fenced content", () => {
    expect(parseJsonFromModel('   ```json\n{"k":"v"}\n```   ')).toEqual({
      k: "v",
    });
  });

  it("throws on garbage", () => {
    expect(() => parseJsonFromModel("not json at all")).toThrow(
      /could not parse JSON/,
    );
  });
});
