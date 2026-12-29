/*
 * A set's optional look. It travels inside the link, so anything in it is
 * untrusted: only hex colors and emoji are ever accepted.
 */
export interface Theme {
  background: string;
  accent: string;
  objects: string[];
}

const HEX = /^#[0-9a-f]{6}$/i;
const EMOJI = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]{1,8}$/u;

export function cleanTheme(value: unknown): Theme | undefined {
  const v = value as Partial<Theme> | null | undefined;
  if (typeof v?.background !== "string" || typeof v.accent !== "string") return;
  if (!HEX.test(v.background) || !HEX.test(v.accent)) return;
  const objects = (Array.isArray(v.objects) ? v.objects : [])
    .filter((o): o is string => typeof o === "string" && EMOJI.test(o))
    .slice(0, 5);
  return { background: v.background, accent: v.accent, objects };
}
