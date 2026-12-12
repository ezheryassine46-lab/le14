const SOUND_URLS = {
  click: "https://www.myinstants.com/media/sounds/tf2-button-click.mp3",
  done: "https://www.myinstants.com/media/sounds/apple-pay-original.mp3",
  error: "https://www.myinstants.com/media/sounds/error-notification.mp3"
};

let audioCtx = null;
const audioCache = {};
let iosUnlocked = false;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getPreloadedAudio(key) {
  if (typeof window === "undefined") return null;
  if (!audioCache[key] && SOUND_URLS[key]) {
    const audio = new Audio(SOUND_URLS[key]);
    audio.preload = "auto";
    audio.playsInline = true;
    audioCache[key] = audio;
  }
  return audioCache[key] || null;
}

function playSynthFallback(type = "click") {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "done") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.29);
    } else if (type === "error") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.linearRampToValueAtTime(175, now + 0.22);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(680, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  } catch {}
}

function playSound(key, playbackRate = 1) {
  try {
    const base = getPreloadedAudio(key);
    if (!base) {
      playSynthFallback(key);
      return;
    }
    base.pause();
    base.currentTime = 0;
    base.muted = false;
    base.volume = key === "click" ? 0.65 : 0.95;
    base.playbackRate = playbackRate;
    const playPromise = base.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => playSynthFallback(key));
    }
  } catch {
    playSynthFallback(key);
  }
}

// Unlocks HTML5 Audio elements on first iOS Safari tap so async Firebase events can play sound
export function unlockAudio() {
  getAudioContext();
  if (iosUnlocked) return;
  iosUnlocked = true;

  Object.keys(SOUND_URLS).forEach((key) => {
    const audio = getPreloadedAudio(key);
    if (!audio) return;
    try {
      audio.muted = true;
      const p = audio.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = false;
        }).catch(() => {
          audio.muted = false;
          iosUnlocked = false;
        });
      }
    } catch {
      audio.muted = false;
      iosUnlocked = false;
    }
  });
}

export function playAddItem(rate = 1) {
  playSound("click", rate);
}

export function playSwitchClick(rate = 1.05) {
  playSound("click", rate);
}

export function playSendOrder() {
  playSound("click", 0.95);
}

export function playOrderAccepted() {
  playSound("done", 1);
}

export function playOrderRefused() {
  playSound("error", 1);
}

export function playErrorSound() {
  playSound("error", 1);
}