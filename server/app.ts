import express from "express";
import path from "node:path";

import { AI_LIMITS } from "../shared/ai.js";
import type { Deck } from "../shared/deck.js";
import { isValidDeck } from "../shared/validation.js";
import type { Ai } from "./gemini.js";
import { createQuota, type QuotaOptions } from "./quota.js";

/*
 * In-memory limits so strangers can't burn through the Gemini quota.
 * They reset on restart (including wake from sleep).
 */
const PER_IP_PER_MINUTE = 5;
const TOTAL_PER_DAY = 100;

function createLimiter() {
  const recent = new Map<string, number[]>();
  let day = "";
  let total = 0;

  return (ip: string): boolean => {
    const now = Date.now();
    const today = new Date(now).toISOString().slice(0, 10);
    if (today !== day) {
      day = today;
      total = 0;
      recent.clear();
    }
    const hits = (recent.get(ip) ?? []).filter((t) => now - t < 60_000);
    if (hits.length >= PER_IP_PER_MINUTE || total >= TOTAL_PER_DAY) {
      return false;
    }
    recent.set(ip, [...hits, now]);
    total += 1;
    return true;
  };
}

/** Copies only the known fields and rejects empty or oversized decks. */
function cleanDeck(value: unknown): Deck | null {
  if (!isValidDeck(value)) return null;

  const cards = value.cards
    .map((c) => ({ term: c.term.trim(), definition: c.definition.trim() }))
    .filter((c) => c.term && c.definition);
  const deck: Deck = {
    version: 1,
    title: value.title,
    description: value.description,
    cards,
  };

  if (
    cards.length === 0 ||
    cards.length > AI_LIMITS.maxCards ||
    JSON.stringify(deck).length > AI_LIMITS.maxChars
  ) {
    return null;
  }
  return deck;
}

export function createApp(ai: Ai | null, clientDir: string, options: QuotaOptions) {
  const app = express();
  const allow = createLimiter();
  const allowUnlock = createLimiter();
  const quota = createQuota(options);

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use("/api", express.json({ limit: "100kb" }));

  app.get("/api/quota", (req, res) => {
    const d = quota.device(req);
    quota.save(req, res, d);
    res.set("Cache-Control", "no-store").json(quota.status(d));
  });

  app.post("/api/redeem", (req, res) => {
    if (!allowUnlock(req.ip ?? "unknown")) {
      res.status(429).json({ error: "Too many tries. Wait a minute." });
      return;
    }
    const d = quota.device(req);
    const problem = quota.redeem(d, req.body?.code);
    if (problem) {
      res.status(400).json({ error: problem });
      return;
    }
    quota.save(req, res, d);
    res.json(quota.status(d));
  });

  app.post("/api/ai/:kind", async (req, res) => {
    const { kind } = req.params;
    if (kind !== "summary" && kind !== "quiz" && kind !== "cards" && kind !== "theme") {
      res.status(404).json({ error: "Not found." });
      return;
    }
    if (!ai) {
      res.status(503).json({ error: "AI features aren't set up." });
      return;
    }
    const notes =
      typeof req.body?.notes === "string"
        ? req.body.notes.trim().slice(0, AI_LIMITS.maxNotes)
        : "";

    // Makers work from a typed request; study tools work from a deck.
    let run: () => Promise<unknown>;
    if (kind === "cards" || kind === "theme") {
      if (!notes) {
        res.status(400).json({ error: "Say what you'd like first." });
        return;
      }
      run = () => ai[kind](notes);
    } else {
      const deck = cleanDeck(req.body?.deck);
      if (!deck) {
        res.status(400).json({
          error: `AI needs 1 to ${AI_LIMITS.maxCards} complete cards and a shorter deck than ${AI_LIMITS.maxChars.toLocaleString("en-US")} characters.`,
        });
        return;
      }
      if (kind === "quiz" && deck.cards.length < 2) {
        res.status(400).json({ error: "A quiz needs at least 2 cards." });
        return;
      }
      run = kind === "quiz" ? () => ai.quiz(deck, notes) : () => ai.summary(deck);
    }
    const d = quota.device(req);
    if (quota.status(d).left === 0) {
      quota.save(req, res, d);
      res.status(402).json({ error: "You've used today's free AI." });
      return;
    }
    if (!allow(req.ip ?? "unknown")) {
      res.status(429).json({ error: "AI is busy. Try again later." });
      return;
    }

    // Count before calling, so parallel requests can't overspend.
    d.used += 1;
    quota.save(req, res, d);

    try {
      res.json(await run());
    } catch (error) {
      d.used -= 1;
      res.removeHeader("Set-Cookie");
      quota.save(req, res, d);
      console.error(`AI ${kind} failed:`, error instanceof Error ? error.message : error);
      res.status(502).json({ error: "The AI request failed. Please try again." });
    }
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  app.use(express.static(clientDir));

  // Single-page app: every other page loads index.html.
  app.get("/{*path}", (_req, res) => {
    res.sendFile(path.join(clientDir, "index.html"));
  });

  return app;
}
