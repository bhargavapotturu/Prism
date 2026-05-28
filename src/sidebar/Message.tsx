import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import type { ChatMessage } from './storage.js';

interface Props {
  message: ChatMessage;
  seekTo: (sec: number) => void;
}

/** Parse [mm:ss] or [h:mm:ss] timestamp tokens into seconds. */
function parseMmSs(token: string): number {
  const parts = token.split(':').map(Number);
  if (parts.length === 2) {
    const [m, s] = parts;
    return (m ?? 0) * 60 + (s ?? 0);
  }
  if (parts.length === 3) {
    const [h, m, s] = parts;
    return (h ?? 0) * 3600 + (m ?? 0) * 60 + (s ?? 0);
  }
  return 0;
}

/** Splits text content to replace [mm:ss] tokens with clickable buttons. */
function TimestampedText({ text, seekTo }: { text: string; seekTo: (s: number) => void }) {
  const parts = text.split(/(\[\d+:\d+(?::\d+)?\])/g);
  return (
    <>
      {parts.map((part, i) => {
        const match = part.match(/^\[(\d+:\d+(?::\d+)?)\]$/);
        if (match && match[1]) {
          const ts = match[1];
          return (
            <button
              key={i}
              onClick={() => seekTo(parseMmSs(ts))}
              className="text-sky-400 underline hover:text-sky-300 text-xs mx-0.5 cursor-pointer"
              title={`Seek to ${ts}`}
            >
              [{ts}]
            </button>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

export function Message({ message, seekTo }: Props) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
      <div
        className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
          isUser
            ? 'bg-sky-700 text-white'
            : 'bg-neutral-800 text-neutral-100'
        }`}
      >
        {message.frameDataUrl && (
          <img
            src={message.frameDataUrl}
            alt="frame"
            className="mb-2 rounded max-w-full"
          />
        )}
        {isUser ? (
          <span className="whitespace-pre-wrap">{message.content}</span>
        ) : (
          // react-markdown + rehype-sanitize: never raw innerHTML model output
          <div className="prose prose-invert prose-sm max-w-none">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeSanitize]}
              components={{
                p: ({ children }) => (
                  <p className="mb-1.5 last:mb-0 leading-relaxed">
                    <TimestampedText
                      text={typeof children === 'string' ? children : String(children ?? '')}
                      seekTo={seekTo}
                    />
                  </p>
                ),
                code: ({ children, className }) => {
                  const isBlock = className?.includes('language-');
                  return isBlock ? (
                    <code className="block bg-neutral-900 rounded p-2 text-xs overflow-x-auto">
                      {children}
                    </code>
                  ) : (
                    <code className="bg-neutral-900 rounded px-1 text-xs">{children}</code>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
