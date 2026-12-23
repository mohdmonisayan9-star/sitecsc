"use client";

import { useEffect, useState } from "react";
import { gradeTest } from "@/app/actions";

type Question = { id: number; question: string; options: string[] };

export function TestRunner({ testId, minutes, questions }: { testId: number; minutes: number; questions: Question[] }) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [deadline, setDeadline] = useState(0);
  const [left, setLeft] = useState(minutes * 60);
  const [result, setResult] = useState<{ score: number; total: number; correct: number[] } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setSending(true);
    setError("");
    try {
      setResult(await gradeTest(testId, answers));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Could not submit. Check your connection and try again.");
    }
    setSending(false);
  }

  useEffect(() => {
    if (!deadline || result) return;
    const timer = setInterval(() => setLeft(Math.max(0, Math.round((deadline - Date.now()) / 1000))), 500);
    return () => clearInterval(timer);
  }, [deadline, result]);

  // Submit once when the timer reaches zero.
  useEffect(() => {
    if (deadline && left === 0 && !result) {
      const timer = setTimeout(submit, 0);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  if (!deadline) {
    return (
      <div className="card text-center">
        <p className="mb-4">
          {questions.length} questions · {minutes} minutes. The timer starts when you press the button.
        </p>
        <button className="btn btn-primary" onClick={() => setDeadline(Date.now() + minutes * 60_000)}>
          Start now
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="sticky top-20 z-10 flex justify-between rounded-xl bg-ink px-4 py-3 font-bold text-white">
        {result ? (
          <span>
            Score: {result.score} / {result.total}
          </span>
        ) : (
          <>
            <span>
              Answered {answers.filter((a) => a !== null).length}/{questions.length}
            </span>
            <span>
              ⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
          </>
        )}
      </div>
      {questions.map((q, i) => (
        <fieldset key={q.id} className="card">
          <legend className="sr-only">Question {i + 1}</legend>
          <p className="mb-3 font-bold">
            {i + 1}. {q.question}
          </p>
          <div className="space-y-2">
            {q.options.map((option, n) => {
              const right = result && result.correct[i] === n;
              const wrong = result && answers[i] === n && !right;
              return (
                <label key={n} className={`flex cursor-pointer gap-3 rounded-lg border px-3 py-2 text-sm ${right ? "border-green-600 bg-green-50" : wrong ? "border-red-500 bg-red-50" : "border-ink/10"}`}>
                  <input
                    type="radio"
                    name={`q${q.id}`}
                    className="accent-brand"
                    disabled={!!result || left === 0}
                    checked={answers[i] === n}
                    onChange={() => setAnswers((a) => a.map((v, k) => (k === i ? n : v)))}
                  />
                  {option}
                  {right && <span className="ml-auto font-bold text-green-700">✓ Correct</span>}
                  {wrong && <span className="ml-auto font-bold text-red-600">✗ Your answer</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {result ? (
        <button className="btn btn-ghost" onClick={() => window.location.reload()}>
          Try again
        </button>
      ) : (
        <button className="btn btn-primary w-full" disabled={sending} onClick={submit}>
          {sending ? "Submitting…" : "Submit test"}
        </button>
      )}
    </div>
  );
}
