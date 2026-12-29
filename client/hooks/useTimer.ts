import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

interface UseTimerOptions {
  duration: number;
  autoStart?: boolean;
  onComplete?: () => void;
}

interface UseTimerReturn {
  remaining: number;
  isRunning: boolean;
  isComplete: boolean;

  start: () => void;
  stop: () => void;
  reset: () => void;
}

export function useTimer({
  duration,
  autoStart = false,
  onComplete,
}: UseTimerOptions): UseTimerReturn {
  const [remaining, setRemaining] =
    useState(Math.max(0, duration));

  const [isRunning, setIsRunning] =
    useState(autoStart);

  const onCompleteRef =
    useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current =
      onComplete;
  }, [onComplete]);

  useEffect(() => {
    setRemaining(
      Math.max(0, duration)
    );
  }, [duration]);

  /* One interval for as long as the timer is running. */
  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const id = window.setInterval(() => {
      setRemaining((current) =>
        Math.max(0, current - 1)
      );
    }, 1000);

    return () => window.clearInterval(id);
  }, [isRunning]);

  useEffect(() => {
    if (isRunning && remaining === 0) {
      setIsRunning(false);
      onCompleteRef.current?.();
    }
  }, [isRunning, remaining]);

  const start = useCallback(() => {
    if (remaining > 0) {
      setIsRunning(true);
    }
  }, [remaining]);

  const stop = useCallback(() => {
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setIsRunning(false);
    setRemaining(
      Math.max(0, duration)
    );
  }, [duration]);

  const isComplete =
    remaining === 0;

  return {
    remaining,
    isRunning,
    isComplete,

    start,
    stop,
    reset,
  };
}
