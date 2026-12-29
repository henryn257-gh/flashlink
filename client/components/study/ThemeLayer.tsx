import { useEffect } from "react";

import type { Theme } from "../../../shared/theme.js";

/** Relative luminance, used to pick readable text colors. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

const isLight = (hex: string) => luminance(hex) > 0.179;

const PLACES = [
  [4, 12], [86, 8], [8, 46], [88, 38], [5, 78],
  [84, 70], [46, 4], [44, 92], [90, 90], [20, 94],
];

/** Recolors the page while mounted and scatters the set's objects behind it. */
function ThemeLayer({ theme }: { theme: Theme }) {
  useEffect(() => {
    const root = document.documentElement;
    const light = isLight(theme.background);
    const text = light ? "#000000" : "#ffffff";
    const toward = (amount: number, color: string) =>
      `color-mix(in srgb, ${color} ${amount}%, ${theme.background})`;
    const colors: Record<string, string> = {
      background: theme.background,
      // Cards move away from the text color, so contrast never drops.
      card: toward(25, light ? "#ffffff" : "#000000"),
      foreground: text,
      "muted-foreground": toward(85, text),
      border: toward(25, text),
      muted: toward(12, text),
      primary: theme.accent,
      "primary-foreground": isLight(theme.accent) ? "#000000" : "#ffffff",
    };
    for (const [name, value] of Object.entries(colors)) {
      root.style.setProperty(`--color-${name}`, value);
    }
    return () => {
      for (const name of Object.keys(colors)) {
        root.style.removeProperty(`--color-${name}`);
      }
    };
  }, [theme]);

  if (theme.objects.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {PLACES.map(([x, y], i) => (
        <span
          key={i}
          className="absolute text-3xl opacity-25"
          style={{ left: `${x}%`, top: `${y}%` }}
        >
          {theme.objects[i % theme.objects.length]}
        </span>
      ))}
    </div>
  );
}

export default ThemeLayer;
