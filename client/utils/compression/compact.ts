/*
 * Smallest link format: drops the repeated JSON field names, then
 * compresses with raw deflate (no gzip header).
 */
import type { Deck } from "../../../shared/deck.js";
import { cleanTheme } from "../../../shared/theme.js";
import { isValidDeck } from "../../../shared/validation.js";
import { assertCompressionSupport } from "./setup";
import type { CompressionStrategy } from "./types";

async function pipe(
  bytes: Uint8Array<ArrayBuffer>,
  transform: CompressionStream | DecompressionStream
): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([bytes]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export const compactCompression: CompressionStrategy = {
  name: "compact",

  async encode(deck: Deck) {
    assertCompressionSupport();
    const rows = [
      deck.title,
      deck.description,
      deck.cards.map((c) => [c.term, c.definition]),
      // Added last, and only if set, so links without a name stay the same.
      ...(deck.author?.trim() || deck.theme ? [deck.author?.trim() ?? ""] : []),
      ...(deck.theme
        ? [[deck.theme.background, deck.theme.accent, deck.theme.objects]]
        : []),
    ];
    const bytes = await pipe(
      new TextEncoder().encode(JSON.stringify(rows)),
      new CompressionStream("deflate-raw")
    );
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return {
      strategy: "compact",
      data: btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""),
    };
  },

  async decode(data: string) {
    assertCompressionSupport();
    const binary = atob(data.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = await pipe(
      Uint8Array.from(binary, (ch) => ch.charCodeAt(0)),
      new DecompressionStream("deflate-raw")
    );
    const [title, description, rows, author, look] = JSON.parse(new TextDecoder().decode(bytes));
    const deck = {
      version: 1,
      title,
      description,
      ...(author ? { author } : {}),
      ...(Array.isArray(look)
        ? { theme: cleanTheme({ background: look[0], accent: look[1], objects: look[2] }) }
        : {}),
      cards: (rows as [string, string][]).map(([term, definition]) => ({ term, definition })),
    };
    if (!isValidDeck(deck)) throw new Error("Invalid deck data.");
    return deck;
  },
};
