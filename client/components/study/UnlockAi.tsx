import { useState } from "react";

import type { Quota } from "../../../shared/quota.js";
import Button from "../common/Button";
import { post } from "../../utils/api";

interface UnlockAiProps {
  onUnlocked: (quota: Quota) => void;
}

/** Shown when today's free AI uses run out. */
function UnlockAi({ onUnlocked }: UnlockAiProps) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const attempt = async (action: () => Promise<void>) => {
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    }
  };

  const redeem = () =>
    attempt(async () => {
      onUnlocked(await post<Quota>("/api/redeem", { code }));
      setCode("");
    });

  return (
    <div className="mt-4 rounded-xl border border-border p-4">
      <p className="font-medium">You've used today's free AI.</p>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void redeem();
        }}
      >
        <input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          aria-label="Promo code"
          placeholder="Promo code"
          autoCapitalize="characters"
          className="min-w-0 flex-1 rounded-lg border border-border bg-card px-3 py-2 text-sm"
        />
        <Button type="submit" disabled={!code.trim()}>
          Redeem
        </Button>
      </form>

      <Button
        variant="secondary"
        className="mt-3"
        onClick={() => setMessage("No ad available right now.")}
      >
        Watch an ad
      </Button>

      {message && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {message}
        </p>
      )}
    </div>
  );
}

export default UnlockAi;
