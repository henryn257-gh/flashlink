import { useEffect, useState } from "react";

import type { Deck } from "../../../shared/deck.js";
import { shuffleItems } from "../../study/features/shuffle";
import Button from "../common/Button";

const PAIRS = 6;

interface Tile {
  id: string;
  pair: number;
  text: string;
}

/** Picks up to six cards with distinct text so every match is unambiguous. */
function deal(deck: Deck): Tile[] {
  const seen = new Set<string>();
  const cards = shuffleItems(deck.cards).filter((c) => {
    const term = c.term.trim();
    const definition = c.definition.trim();
    if (!term || !definition || term === definition || seen.has(term) || seen.has(definition)) {
      return false;
    }
    seen.add(term).add(definition);
    return true;
  });
  return shuffleItems(
    cards.slice(0, PAIRS).flatMap((c, pair) => [
      { id: `t${pair}`, pair, text: c.term },
      { id: `d${pair}`, pair, text: c.definition },
    ])
  );
}

function MatchGame({ deck }: { deck: Deck }) {
  const [tiles, setTiles] = useState<Tile[] | null>(null);
  const [picked, setPicked] = useState<Tile | null>(null);
  const [solved, setSolved] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState("");

  const start = () => {
    setTiles(deal(deck));
    setPicked(null);
    setSolved([]);
    setMisses(0);
    setMessage("");
  };

  useEffect(() => setTiles(null), [deck]);

  const pick = (tile: Tile) => {
    if (!picked || picked.id === tile.id) {
      setPicked(picked ? null : tile);
      setMessage("");
      return;
    }
    if (picked.pair === tile.pair) {
      setSolved((s) => [...s, tile.pair]);
      setMessage("Match!");
    } else {
      setMisses((m) => m + 1);
      setMessage("Not a match.");
    }
    setPicked(null);
  };

  const done = tiles !== null && tiles.length > 0 && solved.length === tiles.length / 2;

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-xl font-semibold">Match game</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Pair each term with its definition. Runs on your device.
      </p>
      <Button variant="secondary" className="mt-4" onClick={start}>
        {tiles ? "New round" : "Play"}
      </Button>

      {tiles && tiles.length < 4 && (
        <p className="mt-4 text-sm">Add at least 2 different, complete cards to play.</p>
      )}

      {tiles && tiles.length >= 4 && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {tiles.map((tile) => {
              const matched = solved.includes(tile.pair);
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={matched}
                  aria-pressed={picked?.id === tile.id}
                  onClick={() => pick(tile)}
                  className={`min-h-20 break-words rounded-lg border p-3 text-sm ${
                    matched
                      ? "border-green-600 bg-green-600/10 opacity-50"
                      : picked?.id === tile.id
                        ? "border-primary bg-primary/10"
                        : "border-border"
                  }`}
                >
                  {tile.text}
                </button>
              );
            })}
          </div>
          <p aria-live="polite" className="mt-4 text-sm font-medium">
            {done ? `All matched with ${misses} misses.` : message}
          </p>
        </>
      )}
    </section>
  );
}

export default MatchGame;
