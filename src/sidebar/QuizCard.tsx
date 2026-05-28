import React, { useState } from 'react';

export interface QuizQuestion {
  question: string;
  options: string[];
  correct: number;
  citation?: string; // e.g. "1:23"
}

interface Props {
  questions: QuizQuestion[];
  seekTo: (sec: number) => void;
}

function parseMmSs(token: string): number {
  const parts = token.split(':').map(Number);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  if (parts.length === 3) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  return 0;
}

function QuizItem({ q, seekTo }: { q: QuizQuestion; seekTo: (s: number) => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="mb-4 border border-neutral-700 rounded-lg p-3">
      <p className="text-sm font-medium text-neutral-100 mb-2">{q.question}</p>
      <div className="space-y-1">
        {q.options.map((opt, i) => {
          let style = 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200';
          if (revealed) {
            if (i === q.correct) style = 'bg-green-800 text-green-100';
            else if (i === selected) style = 'bg-red-800 text-red-200';
            else style = 'bg-neutral-800 text-neutral-500';
          } else if (i === selected) {
            style = 'bg-sky-700 text-white';
          }
          return (
            <button
              key={i}
              disabled={revealed}
              onClick={() => setSelected(i)}
              className={`w-full text-left text-xs rounded px-2 py-1.5 transition-colors ${style}`}
            >
              {String.fromCharCode(65 + i)}. {opt}
            </button>
          );
        })}
      </div>
      {!revealed && (
        <button
          onClick={() => setRevealed(true)}
          className="mt-2 text-xs text-sky-400 hover:text-sky-300 underline"
        >
          Reveal answer
        </button>
      )}
      {revealed && q.citation && (
        <div className="mt-1 text-xs text-neutral-400">
          Reference:{' '}
          <button
            onClick={() => seekTo(parseMmSs(q.citation!))}
            className="text-sky-400 underline hover:text-sky-300"
          >
            [{q.citation}]
          </button>
        </div>
      )}
    </div>
  );
}

export function QuizCard({ questions, seekTo }: Props) {
  return (
    <div className="mt-2">
      <h3 className="text-sm font-semibold text-neutral-300 mb-3">Quiz ({questions.length} questions)</h3>
      {questions.map((q, i) => (
        <QuizItem key={i} q={q} seekTo={seekTo} />
      ))}
    </div>
  );
}
