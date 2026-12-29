/* Fallback for decks too big to share as a link: a plain JSON file. */
import type { Deck } from "../../shared/deck.js";
import { isValidDeck } from "../../shared/validation.js";

export function downloadDeck(deck: Deck): void {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(deck)], { type: "application/json" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${deck.title.replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "deck"}.flashlink.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readDeckFile(file: File): Promise<Deck> {
  const value: unknown = JSON.parse(await file.text());
  if (!isValidDeck(value)) throw new Error("Not a FlashLink deck file.");
  return value;
}
