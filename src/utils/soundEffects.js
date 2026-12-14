const SOUND_URLS = {
  airport: "/sounds/airport-announcement.mp3",
  printer: "/sounds/printer.mp3",
  click: "https://www.myinstants.com/media/sounds/tf2-button-click.mp3",
  done: "/sounds/apple-pay.mp3",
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

let doneBuffer = null;
let doneLoading = null;

function preloadApplePay(ctx) {
  if (!ctx || doneBuffer || doneLoading) return;

  doneLoading = fetch("/sounds/apple-pay.mp3")
    .then(response => {
      if (!response.ok)
        throw new Error("Apple Pay download failed");
      return response.arrayBuffer();
    })
    .then(data => ctx.decodeAudioData(data))
    .then(buffer => {
      doneBuffer = buffer;
    })
    .catch(error => {
      console.warn("[APPLE PAY PRELOAD]",error);
    })
    .finally(() => {
      doneLoading = null;
    });
}

export function unlockAudio() {
  const ctx = getAudioContext();
  preloadApplePay(ctx);

  if (iosUnlocked) return;
  iosUnlocked = true;

  Object.keys(SOUND_URLS).forEach(key => {
    if (key === "done") return;

    const audio = getPreloadedAudio(key);
    if (!audio || !audio.paused) return;

    audio.muted = true;
    audio.volume = 0;

    audio.play().then(() => {
      if (audio.muted) {
        audio.pause();
        audio.currentTime = 0;
      }
    }).catch(() => {
      iosUnlocked = false;
    });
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
  const ctx = getAudioContext();

  if (ctx && doneBuffer && ctx.state === "running") {
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();

      source.buffer = doneBuffer;
      gain.gain.value = 0.95;

      source.connect(gain);
      gain.connect(ctx.destination);

      source.start(0);

      source.onended = () => {
        source.disconnect();
        gain.disconnect();
      };

      return;
    } catch(error) {
      console.warn("[APPLE PAY]",error);
    }
  }

  playSound("done",1);
}


export function playOrderRefused() {
  playSound("error", 1);
}

export function playErrorSound() {
  playSound("error", 1);
}

export function getPrinterAudio() {
  return getPreloadedAudio("printer");
}


export function playBarmanAnnouncement() {
  playSound("airport", 1);
}
