import React, { useEffect, useRef, useState } from 'react';
import { Message } from './Message.js';
import { SuggestedQuestions } from './SuggestedQuestions.js';
import { QuizCard } from './QuizCard.js';
import type { ChatMessage } from './storage.js';
import type { QuizQuestion } from './QuizCard.js';

interface Props {
  messages: ChatMessage[];
  streamingId: string | null;
  streamingContent: string;
  suggestedQuestions: string[];
  suggestionsLoading: boolean;
  quizQuestions: QuizQuestion[] | null;
  onSend: (text: string, frameDataUrl?: string, spoilerSafe?: boolean) => void;
  onClear: () => void;
  onQuiz: () => void;
  seekTo: (sec: number) => void;
  captureFrame: () => string | null;
}

export function ChatPanel({
  messages,
  streamingId,
  streamingContent,
  suggestedQuestions,
  suggestionsLoading,
  quizQuestions,
  onSend,
  onClear,
  onQuiz,
  seekTo,
  captureFrame,
}: Props) {
  const [input, setInput] = useState('');
  const [spoilerSafe, setSpoilerSafe] = useState(false);
  const [pendingFrame, setPendingFrame] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  function handleSend() {
    const text = input.trim();
    if (!text) return;
    onSend(text, pendingFrame ?? undefined, spoilerSafe);
    setInput('');
    setPendingFrame(null);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleCaptureFrame() {
    const frame = captureFrame();
    setPendingFrame(frame);
  }

  const isEmpty = messages.length === 0 && !streamingId;

  return (
    <div className="flex flex-col h-full bg-[#0f0f0f] text-neutral-100">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-neutral-800">
        <span className="text-sm font-semibold text-white">Prism</span>
        <div className="flex gap-2">
          <button
            onClick={onQuiz}
            className="text-xs text-neutral-400 hover:text-white px-2 py-1 rounded border border-neutral-700 hover:border-neutral-500 transition-colors"
          >
            Quiz me
          </button>
          <button
            onClick={onClear}
            className="text-xs text-neutral-400 hover:text-red-400 transition-colors"
            title="Clear chat"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {isEmpty && (
          <div className="text-center text-neutral-500 text-xs py-6">
            Ask anything about this video
          </div>
        )}

        {isEmpty && (suggestionsLoading || suggestedQuestions.length > 0) && (
          <SuggestedQuestions
            questions={suggestedQuestions}
            onSelect={(q) => onSend(q, undefined, spoilerSafe)}
            loading={suggestionsLoading}
          />
        )}

        {messages.map((msg) => (
          <Message key={msg.id} message={msg} seekTo={seekTo} />
        ))}

        {/* Streaming message in-flight */}
        {streamingId && streamingContent && (
          <Message
            message={{ id: streamingId, role: 'assistant', content: streamingContent }}
            seekTo={seekTo}
          />
        )}

        {quizQuestions && quizQuestions.length > 0 && (
          <QuizCard questions={quizQuestions} seekTo={seekTo} />
        )}

        <div ref={bottomRef} />
      </div>

      {/* Frame preview */}
      {pendingFrame && (
        <div className="px-3 pb-1 flex items-center gap-2">
          <img src={pendingFrame} alt="frame" className="h-12 rounded border border-neutral-700" />
          <button
            onClick={() => setPendingFrame(null)}
            className="text-xs text-neutral-400 hover:text-red-400"
          >
            Remove
          </button>
        </div>
      )}

      {/* Input bar */}
      <div className="px-3 py-2 border-t border-neutral-800">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about this video…"
            rows={1}
            className="flex-1 bg-neutral-800 text-neutral-100 placeholder-neutral-500 rounded-lg px-3 py-2 text-sm resize-none outline-none focus:ring-1 focus:ring-sky-600 min-h-[36px] max-h-[120px]"
            style={{ overflowY: 'auto' }}
          />
          <button
            onClick={handleCaptureFrame}
            className="p-2 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-700 transition-colors"
            title="Capture current frame"
          >
            📷
          </button>
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="px-3 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg text-sm transition-colors"
          >
            Send
          </button>
        </div>
        <div className="flex items-center mt-1.5">
          <label className="flex items-center gap-1.5 text-xs text-neutral-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={spoilerSafe}
              onChange={(e) => setSpoilerSafe(e.target.checked)}
              className="accent-sky-600"
            />
            Spoiler-safe
          </label>
        </div>
      </div>
    </div>
  );
}
