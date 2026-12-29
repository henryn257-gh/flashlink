import type { Deck } from "../../../shared/deck";

import type {
  CompressionResult,
  CompressionStrategy,
} from "./types";

import { compactCompression } from "./compact";
import { chainCompression } from "./chain";
import { singleCompression } from "./single";

export const MAX_RECOMMENDED_URL_LENGTH = 8_000;

const strategies: Record<
  string,
  CompressionStrategy
> = {
  single: singleCompression,
  chain: chainCompression,
  compact: compactCompression,
};

/*
 * Deck data goes after "#", which browsers never send to the server.
 * Older "single" and "chain" links still decode.
 */
export async function encodeDeck(
  deck: Deck
): Promise<CompressionResult> {
  return compactCompression.encode(deck);
}

export async function decodeDeck(
  strategy: string,
  data: string
): Promise<Deck> {
  const compressionStrategy =
    strategies[strategy];

  if (!compressionStrategy) {
    throw new Error(
      `Unsupported compression strategy: ${strategy}`
    );
  }

  return compressionStrategy.decode(data);
}

export function getCompressionInfo(
  result: CompressionResult
) {
  const url = `${window.location.origin}/study#${result.strategy}.${result.data}`;

  return {
    strategy: result.strategy,
    url,
    length: url.length,
    exceedsRecommendedLength:
      url.length >
      MAX_RECOMMENDED_URL_LENGTH,
  };
}
