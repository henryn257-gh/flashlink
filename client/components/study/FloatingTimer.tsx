import { useTimer } from "../../hooks/useTimer";
import { DEFAULT_TIMER_SECONDS } from "../../study/features/timer";
import StudyTimer from "../common/StudyTimer";

/** Mounted only while the Timer setting is on. */
function FloatingTimer() {
  const { remaining, isRunning, isComplete, start, stop, reset } = useTimer({
    duration: DEFAULT_TIMER_SECONDS,
  });

  return (
    <StudyTimer
      secondsRemaining={remaining}
      isRunning={isRunning}
      isFinished={isComplete}
      onStart={start}
      onPause={stop}
      onReset={reset}
    />
  );
}

export default FloatingTimer;
