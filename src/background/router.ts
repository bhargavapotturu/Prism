/**
 * Prism — Background service worker (Manifest V3).
 *
 * Responsibilities:
 *  1. Maintain long-lived ports (named "prism") for streaming responses back to
 *     content scripts.
 *  2. Handle one-shot chrome.runtime.onMessage requests.
 *  3. Dispatch to handler stubs by message.type.
 *
 * Handler stubs reply with STREAM_ERROR("not implemented yet").
 * The llm-client agent (Phase 2) will replace these stubs with real logic.
 */

import {
  PrismMessage,
  StreamChunkMessage,
  StreamDoneMessage,
  StreamErrorMessage,
  AskQuestionMessage,
  GetSuggestedQuestionsMessage,
  GenerateQuizMessage,
  isAskQuestion,
  isGetSuggestedQuestions,
  isGenerateQuiz,
  streamChunk,
  streamDone,
  streamError,
  newRequestId,
  PORT_NAME,
} from '../shared/messages';

// ---------------------------------------------------------------------------
// Port registry — keyed by tab ID so we can fan out to the correct port
// ---------------------------------------------------------------------------

const ports = new Map<number, chrome.runtime.Port>();

// ---------------------------------------------------------------------------
// Streaming helpers
// ---------------------------------------------------------------------------

type StreamResponder = {
  chunk: (delta: string) => void;
  done: () => void;
  error: (msg: string) => void;
};

function makeResponder(port: chrome.runtime.Port, requestId: string): StreamResponder {
  return {
    chunk: (delta: string) => {
      const msg: StreamChunkMessage = streamChunk(requestId, delta);
      port.postMessage(msg);
    },
    done: () => {
      const msg: StreamDoneMessage = streamDone(requestId);
      port.postMessage(msg);
    },
    error: (msg: string) => {
      const errMsg: StreamErrorMessage = streamError(requestId, msg);
      port.postMessage(errMsg);
    },
  };
}

// ---------------------------------------------------------------------------
// Handler stubs — Phase 2 (llm-client) replaces these
// ---------------------------------------------------------------------------

function handleAskQuestion(
  message: AskQuestionMessage,
  respond: StreamResponder,
): void {
  console.log('[Prism background] handleAskQuestion stub:', message);
  respond.error('not implemented yet');
  respond.done();
}

function handleGetSuggestedQuestions(
  message: GetSuggestedQuestionsMessage,
  respond: StreamResponder,
): void {
  console.log('[Prism background] handleGetSuggestedQuestions stub:', message);
  respond.error('not implemented yet');
  respond.done();
}

function handleGenerateQuiz(
  message: GenerateQuizMessage,
  respond: StreamResponder,
): void {
  console.log('[Prism background] handleGenerateQuiz stub:', message);
  respond.error('not implemented yet');
  respond.done();
}

// ---------------------------------------------------------------------------
// Port-based (long-lived) connection handler
// ---------------------------------------------------------------------------

chrome.runtime.onConnect.addListener((port: chrome.runtime.Port) => {
  if (port.name !== PORT_NAME) return;

  const tabId = port.sender?.tab?.id;
  if (tabId !== undefined) {
    ports.set(tabId, port);
  }

  console.log('[Prism background] port connected, tabId:', tabId);

  port.onMessage.addListener((rawMessage: unknown) => {
    const message = rawMessage as PrismMessage;
    // Use requestId from message if it carries one; otherwise generate a fallback.
    const requestId = 'requestId' in message && typeof message.requestId === 'string'
      ? message.requestId
      : newRequestId();
    const respond = makeResponder(port, requestId);

    console.log('[Prism background] port message received:', message.type);

    dispatch(message, respond);
  });

  port.onDisconnect.addListener(() => {
    if (tabId !== undefined) {
      ports.delete(tabId);
    }
    console.log('[Prism background] port disconnected, tabId:', tabId);
  });
});

// ---------------------------------------------------------------------------
// One-shot message handler (fallback / options page communication)
// ---------------------------------------------------------------------------

chrome.runtime.onMessage.addListener(
  (
    rawMessage: unknown,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: unknown) => void,
  ) => {
    const message = rawMessage as PrismMessage;
    const tabId = sender.tab?.id;

    console.log('[Prism background] onMessage received:', message.type, 'from tabId:', tabId);

    // Try to find an existing port for streaming; fall back to sendResponse for errors.
    const port = tabId !== undefined ? ports.get(tabId) : undefined;

    if (port) {
      const requestId = 'requestId' in message && typeof message.requestId === 'string'
        ? message.requestId
        : newRequestId();
      const respond = makeResponder(port, requestId);
      dispatch(message, respond);
    } else {
      // No port available — send error via sendResponse.
      const reqId = 'requestId' in message && typeof message.requestId === 'string'
        ? message.requestId
        : 'none';
      const errMsg: StreamErrorMessage = streamError(reqId, 'no streaming port available');
      sendResponse(errMsg);
    }

    // Return true to keep the message channel open for async responses.
    return true;
  },
);

// ---------------------------------------------------------------------------
// Central dispatcher
// ---------------------------------------------------------------------------

function dispatch(message: PrismMessage, respond: StreamResponder): void {
  if (isAskQuestion(message)) {
    handleAskQuestion(message, respond);
  } else if (isGetSuggestedQuestions(message)) {
    handleGetSuggestedQuestions(message, respond);
  } else if (isGenerateQuiz(message)) {
    handleGenerateQuiz(message, respond);
  } else {
    // Remaining branch: StreamChunk/StreamDone/StreamError — these are
    // background→content messages that should not be sent TO the background.
    const unhandled = message satisfies StreamChunkMessage | StreamDoneMessage | StreamErrorMessage;
    console.warn('[Prism background] unexpected inbound message type:', unhandled.type);
    respond.error(`unexpected message type: ${unhandled.type}`);
  }
}

console.log('[Prism background] service worker started');
