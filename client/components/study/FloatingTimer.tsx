import { useTimer } from "../../hooks/useTimer";
import { beep, unlockAudio } from "../../utils/beep";
import StudyTimer from "../common/StudyTimer";

interface FloatingTimerProps {
  duration: number;
  onDurationChange: (seconds: number) => void;
}

/** Mounted only while the Timer setting is on. */
function FloatingTimer({ duration, onDurationChange }: FloatingTimerProps) {
  const { remaining, isRunning, isComplete, start, stop, reset } = useTimer({
    duration,
    onComplete: beep,
  });

  return (
    <StudyTimer
      secondsRemaining={remaining}
      isRunning={isRunning}
      isFinished={isComplete}
      duration={duration}
      onDurationChange={onDurationChange}
      onStart={() => {
        unlockAudio();
        start();
      }}
      onPause={stop}
      onReset={reset}
    />
  );
}

export default FloatingTimer;
