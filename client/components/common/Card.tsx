import {
  useEffect,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

interface CardProps {
  term: string;
  definition: string;
  flipped?: boolean;
  onFlip?: (flipped: boolean) => void;
  disabled?: boolean;
  footer?: ReactNode;
  className?: string;
  termsFirst?: boolean;
  animate?: boolean;
}

function Card({
  term,
  definition,
  flipped: controlledFlipped,
  onFlip,
  disabled = false,
  footer,
  className = "",
  termsFirst = true,
  animate = true,
}: CardProps) {
  const front = termsFirst
    ? { label: "Term", text: term || "No term" }
    : { label: "Definition", text: definition || "No definition" };
  const back = termsFirst
    ? { label: "Definition", text: definition || "No definition" }
    : { label: "Term", text: term || "No term" };
  const [internalFlipped, setInternalFlipped] =
    useState(false);

  const isControlled =
    controlledFlipped !== undefined;

  const flipped = isControlled
    ? controlledFlipped
    : internalFlipped;

  useEffect(() => {
    if (isControlled) {
      return;
    }

    setInternalFlipped(false);
  }, [term, definition, isControlled, termsFirst]);

  const handleFlip = () => {
    if (disabled) {
      return;
    }

    const nextFlipped = !flipped;

    if (!isControlled) {
      setInternalFlipped(nextFlipped);
    }

    onFlip?.(nextFlipped);
  };

const handleKeyDown = (
  event: KeyboardEvent<HTMLDivElement>
) => {
    if (
      event.key === " " ||
      event.key === "Enter"
    ) {
      event.preventDefault();
      handleFlip();
    }
  };

  return (
    <div className={className}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={`${(flipped ? back : front).label}: ${(flipped ? back : front).text}. Press Space to flip.`}
        aria-disabled={disabled}
        onClick={handleFlip}
        onKeyDown={handleKeyDown}
        className={[
          "group relative min-h-[320px] w-full",
          "cursor-pointer select-none",
          "perspective-[1200px]",
          disabled
            ? "cursor-not-allowed opacity-60"
            : "",
        ].join(" ")}
      >
        <div
          className={[
            "relative min-h-[320px] w-full",
            "[transform-style:preserve-3d]",
            animate ? "transition-transform duration-500 ease-out" : "",
            flipped
              ? "[transform:rotateY(180deg)]"
              : "",
          ].join(" ")}
        >
          <div
            className={[
              "absolute inset-0",
              "[backface-visibility:hidden]",
              "rounded-2xl border border-border",
              "bg-card p-8 shadow-lg",
              "flex flex-col items-center justify-center",
              "text-center",
            ].join(" ")}
          >
            <span className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {front.label}
            </span>

            <p className="max-w-2xl text-2xl font-semibold leading-relaxed sm:text-3xl">
              {front.text}
            </p>

            <span className="mt-8 text-sm text-muted-foreground">
              Click or press Space to flip
            </span>
          </div>

          <div
            className={[
              "absolute inset-0",
              "[backface-visibility:hidden]",
              "[transform:rotateY(180deg)]",
              "rounded-2xl border border-border",
              "bg-card p-8 shadow-lg",
              "flex flex-col items-center justify-center",
              "text-center",
            ].join(" ")}
          >
            <span className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {back.label}
            </span>

            <p className="max-w-2xl text-xl leading-relaxed sm:text-2xl">
              {back.text}
            </p>

            <span className="mt-8 text-sm text-muted-foreground">
              Click or press Space to flip back
            </span>
          </div>
        </div>
      </div>

      {footer && (
        <div className="mt-4">
          {footer}
        </div>
      )}
    </div>
  );
}

export default Card;
