let audioCtx = null;
let audioUnlocked = false;

function getCtx() {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Unlock Web Audio hardware on very first user tap/touch on mobile Safari & Chrome
export function unlockAudio() {
  const ctx = getCtx();
  if (!ctx || audioUnlocked) return;
  try {
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    audioUnlocked = true;
  } catch {
    // Ignore if browser blocks until next interaction
  }
}

if (typeof window !== "undefined") {
  const unlockOnce = () => {
    unlockAudio();
    if (audioUnlocked) {
      window.removeEventListener("pointerdown", unlockOnce, true);
      window.removeEventListener("touchstart", unlockOnce, true);
      window.removeEventListener("keydown", unlockOnce, true);
    }
  };
  window.addEventListener("pointerdown", unlockOnce, true);
  window.addEventListener("touchstart", unlockOnce, true);
  window.addEventListener("keydown", unlockOnce, true);
}

function withReadyAudio(fn) {
  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    ctx.resume().then(() => fn(ctx)).catch(() => {});
  } else {
    fn(ctx);
  }
}

// 1. Brass Pull-Cord Lamp Switch Sound (Light ON / Dark OFF)
export function playSwitchClick(turningOn = true) {
  withReadyAudio((ctx) => {
    const now = ctx.currentTime;

    const oscClick = ctx.createOscillator();
    const gainClick = ctx.createGain();
    oscClick.type = "triangle";
    oscClick.frequency.setValueAtTime(turningOn ? 980 : 640, now);
    oscClick.frequency.exponentialRampToValueAtTime(190, now + 0.055);

    gainClick.gain.setValueAtTime(0.32, now);
    gainClick.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    oscClick.connect(gainClick);
    gainClick.connect(ctx.destination);
    oscClick.start(now);
    oscClick.stop(now + 0.07);

    if (turningOn) {
      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chime.type = "sine";
      chime.frequency.setValueAtTime(587.33, now + 0.035);
      chime.frequency.exponentialRampToValueAtTime(880, now + 0.3);
      chimeGain.gain.setValueAtTime(0.16, now + 0.035);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      chime.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      chime.start(now + 0.035);
      chime.stop(now + 0.4);
    }
  });
}

// 2. Soft Luxury Pop when Adding Drink or Adjusting Sugar
export function playAddItem(pitchMultiplier = 1) {
  withReadyAudio((ctx) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(480 * pitchMultiplier, now);
    osc.frequency.exponentialRampToValueAtTime(740 * pitchMultiplier, now + 0.09);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  });
}

// 3. "Safi" Send Order + Thermal Printer Start
export function playSendOrder() {
  withReadyAudio((ctx) => {
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const start = now + idx * 0.095;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.24, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  });
}

// 4. Barman Accepted Order (Warm Golden Bell Chime)
export function playOrderAccepted() {
  withReadyAudio((ctx) => {
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const start = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.28, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.62);
    });
  });
}

// 5. Barman Refused / Order Cancelled (Gentle Descending Tone)
export function playOrderRefused() {
  withReadyAudio((ctx) => {
    const now = ctx.currentTime;
    const notes = [392.0, 293.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const start = now + i * 0.16;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.26, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  });
}

// 6. Realistic Thermal Paper Tear Sound
export function playPaperTear() {
  withReadyAudio((ctx) => {
    const now = ctx.currentTime;
    const duration = 0.26;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  });
}

export const playNewOrder = playOrderAccepted;
export const playOrderSound = playOrderAccepted;
export const playNotification = playOrderAccepted;
export const playBell = playOrderAccepted;
export const playSuccess = playOrderAccepted;
export const playClick = playAddItem;
export const playError = playOrderRefused;