/**
 * FlashLink
 * Shared deck model.
 * Imported by both the client and server.
 */

import type { Theme } from "./theme.js";

export const DECK_VERSION = 1 as const;

export interface Card {
  term: string;
  definition: string;
}

export interface Deck {
  version: typeof DECK_VERSION;
  title: string;
  description: string;
  /** Optional; older links don't have it. */
  author?: string;
  /** Optional look; validate with cleanTheme before use. */
  theme?: Theme;
  cards: Card[];
}

/**
 * Creates an empty deck.
 */
export function createEmptyDeck(): Deck {
  return {
    version: DECK_VERSION,
    title: "",
    description: "",
    cards: [],
  };
}

/**
 * Creates a blank card.
 */
export function createEmptyCard(): Card {
  return {
    term: "",
    definition: "",
  };
}
