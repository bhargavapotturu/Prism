import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  PORT_NAME,
  newRequestId,
  isStreamChunk,
  isStreamDone,
  isStreamError,
  type PrismMessage,
} from '../shared/messages.js';
import { parseJsonFromModel } from '../llm/index.js';
import { loadChat, saveChat, clearChat, type ChatMessage } from './storage.js';
import { ChatPanel } from './ChatPanel.js';
import type { QuizQuestion } from './QuizCard.js';

interface Props {
  videoId: string;
  getPlayheadSec: () => number;
  seekTo: (sec: number) => void;
  captureFrame: () => string | null;
}

export function Sidebar({ videoId, getPlayheadSec, seekTo, captureFrame }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [streamingContent, setStreamingContent] = useState('');
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[] | null>(null);

  const portRef = useRef<chrome.runtime.Port | null>(null);
  // Accumulate streaming deltas keyed by requestId
  const streamBuffers = useRef<Record<string, string>>({});
  // Track which requestId is a quiz or suggest
  const requestModes = useRef<Record<string, 'answer' | 'quiz' | 'suggest'>>({});

  // Connect/reconnect port
  const connectPort = useCallback(() => {
    const port = chrome.runtime.connect({ name: PORT_NAME });
    portRef.current = port;

    port.onMessage.addListener((msg: unknown) => {
      const m = msg as PrismMessage;
      if (isStreamChunk(m)) {
        streamBuffers.current[m.requestId] = (streamBuffers.current[m.requestId] ?? '') + m.delta;
        const mode = requestModes.current[m.requestId];
        if (mode === 'answer') {
          setStreamingId(m.requestId);
          setStreamingContent(streamBuffers.current[m.requestId] ?? '');
        }
      } else if (isStreamDone(m)) {
        const buf = streamBuffers.current[m.requestId] ?? '';
        const mode = requestModes.current[m.requestId];

        if (mode === 'answer') {
          const assistantMsg: ChatMessage = {
            id: m.requestId,
            role: 'assistant',
            content: buf,
          };
          setMessages((prev) => {
            const updated = [...prev, assistantMsg];
            saveChat(videoId, updated);
            return updated;
          });
          setStreamingId(null);
          setStreamingContent('');
        } else if (mode === 'suggest') {
          setSuggestionsLoading(false);
          try {
            const parsed = parseJsonFromModel(buf) as unknown;
            if (Array.isArray(parsed)) {
              setSuggestedQuestions(parsed.filter((x): x is string => typeof x === 'string'));
            }
          } catch {
            // ignore parse errors gracefully
          }
        } else if (mode === 'quiz') {
          try {
            const parsed = parseJsonFromModel(buf) as unknown;
            if (Array.isArray(parsed)) {
              setQuizQuestions(parsed as QuizQuestion[]);
            }
          } catch {
            // ignore parse errors gracefully
          }
        }

        delete streamBuffers.current[m.requestId];
        delete requestModes.current[m.requestId];
      } else if (isStreamError(m)) {
        const mode = requestModes.current[m.requestId];
        if (mode === 'answer') {
          const errMsg: ChatMessage = {
            id: m.requestId,
            role: 'assistant',
            content: `Error: ${m.error}`,
          };
          setMessages((prev) => {
            const updated = [...prev, errMsg];
            saveChat(videoId, updated);
            return updated;
          });
          setStreamingId(null);
          setStreamingContent('');
        } else if (mode === 'suggest') {
          setSuggestionsLoading(false);
        }
        delete streamBuffers.current[m.requestId];
        delete requestModes.current[m.requestId];
      }
    });

    port.onDisconnect.addListener(() => {
      portRef.current = null;
    });

    return port;
  }, [videoId]);

  // On videoId change: reset state and reload chat
  useEffect(() => {
    setMessages([]);
    setSuggestedQuestions([]);
    setQuizQuestions(null);
    setStreamingId(null);
    setStreamingContent('');
    streamBuffers.current = {};
    requestModes.current = {};

    loadChat(videoId).then(setMessages);

    if (!portRef.current) connectPort();

    // Fire suggested questions fetch
    setSuggestionsLoading(true);
    const port = portRef.current ?? connectPort();
    const reqId = newRequestId();
    requestModes.current[reqId] = 'suggest';
    const suggestMsg: PrismMessage = {
      type: 'GET_SUGGESTED_QUESTIONS',
      requestId: reqId,
      videoId,
    };
    port.postMessage(suggestMsg);
  }, [videoId, connectPort]);

  function handleSend(text: string, frameDataUrl?: string, spoilerSafe = false) {
    const port = portRef.current ?? connectPort();
    const requestId = newRequestId();
    requestModes.current[requestId] = 'answer';

    const userMsg: ChatMessage = {
      id: `user-${requestId}`,
      role: 'user',
      content: text,
      frameDataUrl,
    };
    setMessages((prev) => {
      const updated = [...prev, userMsg];
      saveChat(videoId, updated);
      return updated;
    });

    const askMsg: PrismMessage = {
      type: 'ASK_QUESTION',
      requestId,
      videoId,
      question: text,
      mode: 'answer',
      frameDataUrl,
      spoilerSafe,
      playheadSec: getPlayheadSec(),
    };
    port.postMessage(askMsg);
  }

  function handleQuiz() {
    const port = portRef.current ?? connectPort();
    const requestId = newRequestId();
    requestModes.current[requestId] = 'quiz';
    setQuizQuestions(null);
    const quizMsg: PrismMessage = {
      type: 'GENERATE_QUIZ',
      requestId,
      videoId,
    };
    port.postMessage(quizMsg);
  }

  function handleClear() {
    setMessages([]);
    setQuizQuestions(null);
    setSuggestedQuestions([]);
    clearChat(videoId);
  }

  return (
    <div
      className="flex flex-row"
      style={{ fontFamily: 'system-ui, sans-serif' }}
    >
      {/* Expanded panel */}
      {expanded && (
        <div className="w-[380px] h-[calc(100vh-56px)] flex flex-col rounded-l-lg overflow-hidden border border-neutral-700 shadow-2xl">
          <ChatPanel
            messages={messages}
            streamingId={streamingId}
            streamingContent={streamingContent}
            suggestedQuestions={suggestedQuestions}
            suggestionsLoading={suggestionsLoading}
            quizQuestions={quizQuestions}
            onSend={handleSend}
            onClear={handleClear}
            onQuiz={handleQuiz}
            seekTo={seekTo}
            captureFrame={captureFrame}
          />
        </div>
      )}

      {/* Collapse/expand tab — always visible */}
      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-9 flex items-center justify-center bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 rounded-r-lg cursor-pointer transition-colors"
        style={{ writingMode: 'vertical-rl', minHeight: '80px' }}
        title={expanded ? 'Collapse Prism' : 'Open Prism'}
        aria-label={expanded ? 'Collapse Prism' : 'Open Prism'}
      >
        <span
          className="text-xs font-semibold text-neutral-300 select-none"
          style={{ transform: 'rotate(180deg)', display: 'inline-block' }}
        >
          Ask Prism
        </span>
      </button>
    </div>
  );
}
