import { useEffect, useState } from "react";

import { AI_LIMITS, type Quiz, type Summary } from "../../../shared/ai.js";
import type { Deck } from "../../../shared/deck.js";
import type { Quota } from "../../../shared/quota.js";
import Button from "../common/Button";
import { post } from "../../utils/api";
import UnlockAi from "./UnlockAi";

interface AiPanelProps {
  deck: Deck;
  mode: "summary" | "quiz";
  quota: Quota | null;
  onQuota: (quota: Quota) => void;
  refreshQuota: () => void;
}

function AiPanel({ deck, mode, quota, onQuota, refreshQuota }: AiPanelProps) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState<"summary" | "quiz" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    setSummary(null);
    setQuiz(null);
    setAnswers({});
    setError(null);
  }, [deck]);

  const run = async (kind: "summary" | "quiz") => {
    setBusy(kind);
    setError(null);
    try {
      if (kind === "summary") {
        setSummary(await post<Summary>(`/api/ai/${kind}`, { deck }));
      } else {
        const next = await post<Quiz>(`/api/ai/${kind}`, { deck, notes });
        setAnswers({});
        setQuiz(next);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      refreshQuota();
      setBusy(null);
    }
  };

  const answered = Object.keys(answers).length;
  const score =
    quiz?.questions.filter((q, i) => answers[i] === q.answerIndex).length ?? 0;

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{mode === "quiz" ? "AI quiz" : "AI summary"}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        This sends this deck to Google Gemini. AI can make mistakes.
      </p>

      {mode === "quiz" && (
        <label className="mt-4 block text-sm font-medium">
          Extra instructions (optional)
          <input
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={AI_LIMITS.maxNotes}
            placeholder="e.g. make it harder, 5 questions"
            className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 font-normal"
          />
        </label>
      )}

      <Button className="mt-4" onClick={() => run(mode)} disabled={busy !== null || quota?.left === 0}>
        {mode === "summary"
          ? busy ? "Summarizing…" : "Summarize"
          : busy ? "Writing quiz…" : quiz ? "New quiz" : "Make quiz"}
      </Button>

      {quota && quota.left > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          {quota.left} AI {quota.left === 1 ? "use" : "uses"} left today
        </p>
      )}

      {quota?.left === 0 && (
        <UnlockAi onUnlocked={onQuota} />
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}

      {mode === "summary" && summary && (
        <div className="mt-6">
          <p>{summary.overview}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {summary.keyPoints.map((point, i) => (
              <li key={i}>{point}</li>
            ))}
          </ul>
        </div>
      )}

      {mode === "quiz" && quiz && (
        <div className="mt-6 space-y-6">
          {quiz.questions.map((q, i) => (
            <fieldset key={i}>
              <legend className="font-medium">
                {i + 1}. {q.question}
              </legend>
              <div className="mt-2 grid gap-2">
                {q.choices.map((choice, c) => {
                  const picked = answers[i] !== undefined;
                  const right = picked && c === q.answerIndex;
                  const wrong = answers[i] === c && c !== q.answerIndex;
                  return (
                    <button
                      key={c}
                      type="button"
                      disabled={picked}
                      onClick={() => setAnswers((a) => ({ ...a, [i]: c }))}
                      className={`rounded-lg border px-4 py-2 text-left text-sm ${
                        right
                          ? "border-green-600 bg-green-600/10"
                          : wrong
                            ? "border-red-600 bg-red-600/10"
                            : "border-border"
                      }`}
                    >
                      {choice}
                      {right ? " ✓" : wrong ? " ✗" : ""}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          {answered === quiz.questions.length && (
            <p aria-live="polite" className="font-semibold">
              Score: {score} / {quiz.questions.length}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export default AiPanel;
