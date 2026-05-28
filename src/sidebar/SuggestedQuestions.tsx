import React from 'react';

interface Props {
  questions: string[];
  onSelect: (q: string) => void;
  loading: boolean;
}

export function SuggestedQuestions({ questions, onSelect, loading }: Props) {
  if (loading) {
    return (
      <div className="flex gap-2 flex-wrap mb-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-7 w-28 rounded-full bg-neutral-700 animate-pulse" />
        ))}
      </div>
    );
  }

  if (questions.length === 0) return null;

  return (
    <div className="flex gap-2 flex-wrap mb-3">
      {questions.slice(0, 5).map((q, i) => (
        <button
          key={i}
          onClick={() => onSelect(q)}
          className="text-xs bg-neutral-700 hover:bg-neutral-600 text-neutral-200 rounded-full px-3 py-1.5 transition-colors text-left"
        >
          {q}
        </button>
      ))}
    </div>
  );
}
