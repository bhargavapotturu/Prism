import { describe, expect, it, vi, beforeEach } from "vitest";

// ---------------------------------------------------------------------------
// Mocks for the @google/generative-ai SDK
// ---------------------------------------------------------------------------

const cacheCreateMock = vi.fn();
const getModelMock = vi.fn();
const getModelFromCacheMock = vi.fn();
const generateContentStreamMock = vi.fn();

vi.mock("@google/generative-ai", () => {
  class GoogleGenerativeAI {
    constructor(public apiKey: string) {}
    getGenerativeModel = (...args: unknown[]) => getModelMock(...args);
    getGenerativeModelFromCachedContent = (...args: unknown[]) =>
      getModelFromCacheMock(...args);
  }
  return { GoogleGenerativeAI };
});

vi.mock("@google/generative-ai/server", () => {
  class GoogleAICacheManager {
    constructor(public apiKey: string) {}
    create = (...args: unknown[]) => cacheCreateMock(...args);
  }
  return { GoogleAICacheManager };
});

// ---------------------------------------------------------------------------
// chrome.storage shim
// ---------------------------------------------------------------------------

interface StorageShim {
  storage?: {
    sync: { get: (k: string) => Promise<Record<string, unknown>> };
  };
}

function setApiKey(key: string | undefined): void {
  const g = globalThis as unknown as { chrome?: StorageShim };
  if (key === undefined) {
    delete g.chrome;
    return;
  }
  g.chrome = {
    storage: {
      sync: {
        get: async (_k: string) => ({ geminiApiKey: key }),
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function* makeStream(chunks: string[]): AsyncGenerator<{ text: () => string }> {
  for (const c of chunks) yield { text: () => c };
}

function wireModel(chunks: string[]): void {
  generateContentStreamMock.mockResolvedValue({
    stream: makeStream(chunks),
    response: Promise.resolve({ text: () => chunks.join("") }),
  });
  const model = { generateContentStream: generateContentStreamMock };
  getModelMock.mockReturnValue(model);
  getModelFromCacheMock.mockReturnValue(model);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("GeminiClient", () => {
  beforeEach(() => {
    cacheCreateMock.mockReset();
    getModelMock.mockReset();
    getModelFromCacheMock.mockReset();
    generateContentStreamMock.mockReset();
    setApiKey("FAKE_KEY");
  });

  it("creates a cached content on first call and reuses it on the second", async () => {
    cacheCreateMock.mockResolvedValue({ name: "cachedContents/abc" });
    wireModel(["one ", "two"]);

    const { GeminiClient } = await import("../../src/llm/gemini.js");
    const client = new GeminiClient();

    const collect = async (it: AsyncIterable<string>): Promise<string[]> => {
      const out: string[] = [];
      for await (const d of it) out.push(d);
      return out;
    };

    const first = await collect(
      client.ask({
        videoId: "vid1",
        transcriptText: "[00:00] hi",
        prompt: "Q?",
      }),
    );
    expect(first).toEqual(["one ", "two"]);
    expect(cacheCreateMock).toHaveBeenCalledTimes(1);
    expect(getModelFromCacheMock).toHaveBeenCalledTimes(1);

    wireModel(["three"]);
    const second = await collect(
      client.ask({
        videoId: "vid1",
        transcriptText: "[00:00] hi",
        prompt: "Q2?",
      }),
    );
    expect(second).toEqual(["three"]);
    // No additional cache creation; reuse from in-memory map.
    expect(cacheCreateMock).toHaveBeenCalledTimes(1);
    expect(getModelFromCacheMock).toHaveBeenCalledTimes(2);
  });

  it("streams deltas in order", async () => {
    cacheCreateMock.mockResolvedValue({ name: "cachedContents/x" });
    wireModel(["a", "b", "c", "d"]);

    const { GeminiClient } = await import("../../src/llm/gemini.js");
    const client = new GeminiClient();

    const out: string[] = [];
    for await (const d of client.ask({
      videoId: "vid-order",
      transcriptText: "t",
      prompt: "p",
    })) {
      out.push(d);
    }
    expect(out).toEqual(["a", "b", "c", "d"]);
  });

  it("includes inlineData part when imagePart is provided", async () => {
    // Force inline-mode (no cache) so we can easily inspect the request.
    cacheCreateMock.mockRejectedValue(new Error("too small for cache"));
    wireModel(["ok"]);

    const { GeminiClient } = await import("../../src/llm/gemini.js");
    const client = new GeminiClient();

    for await (const _ of client.ask({
      videoId: "vid-img",
      transcriptText: "t",
      prompt: "describe",
      imagePart: {
        dataUrl: "data:image/png;base64,AAAA",
      },
    })) {
      void _;
    }

    expect(generateContentStreamMock).toHaveBeenCalledTimes(1);
    const req = generateContentStreamMock.mock.calls[0]![0] as {
      contents: Array<{ parts: Array<Record<string, unknown>> }>;
    };
    const parts = req.contents[0]!.parts;
    const inline = parts.find((p) => "inlineData" in p) as
      | { inlineData: { mimeType: string; data: string } }
      | undefined;
    expect(inline).toBeDefined();
    expect(inline!.inlineData.mimeType).toBe("image/png");
    expect(inline!.inlineData.data).toBe("AAAA");
  });

  it("falls back to inline transcript when cache creation fails", async () => {
    cacheCreateMock.mockRejectedValue(new Error("min token threshold"));
    wireModel(["fb"]);

    const { GeminiClient } = await import("../../src/llm/gemini.js");
    const client = new GeminiClient();

    const out: string[] = [];
    for await (const d of client.ask({
      videoId: "vid-fb",
      transcriptText: "[00:00] short",
      prompt: "q",
    })) {
      out.push(d);
    }
    expect(out).toEqual(["fb"]);
    expect(getModelFromCacheMock).not.toHaveBeenCalled();
    expect(getModelMock).toHaveBeenCalledTimes(1);
    const arg = getModelMock.mock.calls[0]![0] as { systemInstruction?: string };
    expect(arg.systemInstruction).toContain("short");
  });

  it("throws a recognizable error when the API key is missing", async () => {
    setApiKey(undefined);
    const { GeminiClient } = await import("../../src/llm/gemini.js");
    const client = new GeminiClient();

    const iter = client.ask({
      videoId: "v",
      transcriptText: null,
      prompt: "q",
    });
    await expect(async () => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      for await (const _ of iter) {
        /* noop */
      }
    }).rejects.toThrow(/API key|chrome\.storage/i);
  });
});
