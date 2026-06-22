// Sound effects synthesizer using the Web Audio API

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// 1. A short, metallic clicking sound for wheel pointer ticking
export function playTick() {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.04);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch (error) {
    console.warn('AudioContext failed to playback:', error);
  }
}

// 2. Clear click/tap tone
export function playButtonFeedback() {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.setValueAtTime(554.37, ctx.currentTime + 0.06); // Major 3rd jump

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.16);
  } catch (err) {}
}

// 3. Dual-tone bell ringing sound (prep timer ended)
export function playBellRinger() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Play the lower tone
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    gain1.gain.setValueAtTime(0.15, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 1.3);

    // Play the higher harmonic tone
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.05); // A5 for harmony
    gain2.gain.setValueAtTime(0.1, now + 0.05);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.05);
    osc2.stop(now + 1.1);
  } catch (err) {}
}

// 4. Crisp, deep, mechanical digital beep for the 3-2-1 countdown
export function playCountdownBeep(isFinal: boolean = false) {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    if (isFinal) {
      // Magnificent high-energy major signal chime to signal START!
      const frequencies = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 Triad
      frequencies.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = i === 3 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.05, now + 0.35);

        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.55);
      });
    } else {
      // Punchy digital retro beep
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(587.33, now); // D5
      osc2.frequency.setValueAtTime(1174.66, now); // D6 (harmonic)

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.2);
      osc2.stop(now + 0.2);
    }
  } catch (err) {}
}

// 5. Loud, intense, repeating digital alarm stopwatch timer buzzer
export function playEndBuzzer() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Play 5 intense alarm pulse cycles: BEEP! BEEP! BEEP! BEEP! BEEP!
    const pulseCount = 5;
    const pulseDuration = 0.15; // length of each beep
    const pulseInterval = 0.28; // time between onset of beeps

    for (let i = 0; i < pulseCount; i++) {
      const beepStart = now + i * pulseInterval;
      
      // Dual oscillators with detuning to simulate industrial/hardware resonance
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      // Sawtooth gives the powerful buzz, Triangle rounds it out with volume weight
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(680, beepStart); // 680 Hz standard alert pitch
      osc2.frequency.setValueAtTime(685, beepStart); // Slightly detuned for flanging vibration

      // Intense attack and release curves
      gain.gain.setValueAtTime(0.001, beepStart);
      gain.gain.linearRampToValueAtTime(0.24, beepStart + 0.02); // VERY LOUD AND CRISP ATTACK
      gain.gain.setValueAtTime(0.24, beepStart + pulseDuration - 0.03);
      gain.gain.linearRampToValueAtTime(0.001, beepStart + pulseDuration);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(beepStart);
      osc2.start(beepStart);
      
      osc1.stop(beepStart + pulseDuration + 0.02);
      osc2.stop(beepStart + pulseDuration + 0.02);
    }
  } catch (err) {}
}
