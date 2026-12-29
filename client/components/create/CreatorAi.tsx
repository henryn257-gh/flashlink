import { useState } from "react";

import { AI_LIMITS, type GeneratedSet } from "../../../shared/ai.js";
import { cleanTheme, type Theme } from "../../../shared/theme.js";
import { useQuota } from "../../hooks/useQuota";
import { post } from "../../utils/api";
import Button from "../common/Button";
import ThemeLayer from "../study/ThemeLayer";
import UnlockAi from "../study/UnlockAi";

interface CreatorAiProps {
  theme: Theme | undefined;
  onTheme: (theme: Theme | undefined) => void;
  onSet: (set: GeneratedSet) => void;
}

const inputClass =
  "mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 font-normal";

/** Optional AI helpers on the create page. */
function CreatorAi({ theme, onTheme, onSet }: CreatorAiProps) {
  const [topic, setTopic] = useState("");
  const [look, setLook] = useState("");
  const [busy, setBusy] = useState<"cards" | "theme" | null>(null);
  const [message, setMessage] = useState("");
  const { quota, setQuota, refreshQuota } = useQuota();
  const out = quota?.left === 0;

  const run = async (kind: "cards" | "theme", notes: string) => {
    setBusy(kind);
    setMessage("");
    try {
      if (kind === "cards") {
        const set = await post<GeneratedSet>("/api/ai/cards", { notes });
        onSet(set);
        setMessage(`Added ${set.cards.length} cards. Check them: AI can be wrong.`);
      } else {
        const next = cleanTheme(await post("/api/ai/theme", { notes }));
        if (!next) throw new Error("The AI theme didn't work. Try again.");
        onTheme(next);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      refreshQuota();
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-border bg-card p-6 shadow-sm">
      {theme && <ThemeLayer theme={theme} />}

      <div>
        <h2 className="text-lg font-semibold">AI helpers (optional)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          What you type here is sent to Google Gemini.
          {quota && ` ${quota.left} AI ${quota.left === 1 ? "use" : "uses"} left today.`}
        </p>
      </div>

      <label className="block text-sm font-medium">
        AI set maker
        <input
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          maxLength={AI_LIMITS.maxNotes}
          placeholder="e.g. 10 Spanish food words"
          className={inputClass}
        />
      </label>
      <Button onClick={() => run("cards", topic)} disabled={!topic.trim() || busy !== null || out}>
        {busy === "cards" ? "Making cards…" : "Make cards"}
      </Button>

      <label className="block text-sm font-medium">
        AI theme maker
        <input
          value={look}
          onChange={(event) => setLook(event.target.value)}
          maxLength={AI_LIMITS.maxNotes}
          placeholder="e.g. outer space with planets"
          className={inputClass}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => run("theme", look)} disabled={!look.trim() || busy !== null || out}>
          {busy === "theme" ? "Designing…" : theme ? "New theme" : "Make theme"}
        </Button>
        {theme && (
          <Button variant="secondary" onClick={() => onTheme(undefined)}>
            Remove theme
          </Button>
        )}
      </div>

      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}

      {out && <UnlockAi onUnlocked={setQuota} />}
    </div>
  );
}

export default CreatorAi;
