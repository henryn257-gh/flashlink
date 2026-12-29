import express from "express";
import path from "node:path";

import { AI_LIMITS } from "../shared/ai.js";
import type { Deck } from "../shared/deck.js";
import { isValidDeck } from "../shared/validation.js";
import type { Ai } from "./gemini.js";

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

export function createApp(ai: Ai | null, clientDir: string) {
  const app = express();
  const allow = createLimiter();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use("/api", express.json({ limit: "100kb" }));

  app.post("/api/ai/:kind", async (req, res) => {
    const { kind } = req.params;
    if (kind !== "summary" && kind !== "quiz") {
      res.status(404).json({ error: "Not found." });
      return;
    }
    if (!ai) {
      res.status(503).json({ error: "AI features aren't set up." });
      return;
    }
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
    if (!allow(req.ip ?? "unknown")) {
      res.status(429).json({ error: "AI limit reached. Try again later." });
      return;
    }

    try {
      res.json(await ai[kind](deck));
    } catch (error) {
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
