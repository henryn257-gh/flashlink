/*
 * A short three-beep alarm. Phones only allow sound after a tap, so call
 * unlockAudio() from a click handler before the beep is needed.
 */
let context: AudioContext | null = null;

export function unlockAudio(): void {
  try {
    context ??= new AudioContext();
    void context.resume();
  } catch {
    // No sound support: the timer still shows "Time's up".
  }
}

export function beep(): void {
  if (!context) return;
  for (let i = 0; i < 3; i += 1) {
    const start = context.currentTime + i * 0.35;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = 880;
    volume.gain.setValueAtTime(0.3, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
    tone.connect(volume).connect(context.destination);
    tone.start(start);
    tone.stop(start + 0.25);
  }
}
