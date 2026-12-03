import React, { useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';

export function CaptchaChallenge({
  onVerifiedChange,
  label = 'Verification check required for this action',
}: {
  onVerifiedChange: (verified: boolean) => void;
  label?: string;
}) {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 10000));
  const [answer, setAnswer] = useState('');

  const puzzle = useMemo(() => {
    const a = (seed % 7) + 3;
    const b = ((seed >> 3) % 8) + 2;
    return { a, b, expected: String(a + b) };
  }, [seed]);

  const isCorrect = answer.trim() === puzzle.expected;

  const handleInput = (val: string) => {
    setAnswer(val);
    onVerifiedChange(val.trim() === puzzle.expected);
  };

  const regenerate = () => {
    setSeed(Math.floor(Math.random() * 10000));
    setAnswer('');
    onVerifiedChange(false);
  };

  return (
    <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-[#0D1424] border border-slate-200 dark:border-white/10 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
          <ShieldCheck
            className={`w-3.5 h-3.5 ${isCorrect ? 'text-emerald-500' : 'text-sky-400'}`}
          />
          {label}
        </span>
        <button
          type="button"
          onClick={regenerate}
          className="text-[11px] text-slate-500 hover:text-sky-400 flex items-center gap-1"
        >
          <RefreshCw className="w-3 h-3" />
          New check
        </button>
      </div>
      <div className="flex items-center gap-2">
        <span className="font-mono-nums text-xs font-bold px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
          {puzzle.a} + {puzzle.b} =
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={answer}
          onChange={(e) => handleInput(e.target.value)}
          placeholder="Answer"
          className="w-24 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-mono-nums outline-none focus:border-sky-500"
        />
        <span
          className={`text-xs font-medium ${
            isCorrect ? 'text-emerald-500' : 'text-slate-400'
          }`}
        >
          {isCorrect ? 'Verified' : 'Enter sum'}
        </span>
      </div>
    </div>
  );
}
