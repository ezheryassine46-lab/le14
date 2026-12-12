import bgTrack from "../assets/andriih-elegant-elegant-music-630207.mp3";

const TARGET_VOLUME = 0.28;

let audio = null;
let fadeTimer = null;
let isPlaying = false;
let isMuted =
  typeof window !== "undefined" &&
  localStorage.getItem("le14_music_muted") === "true";

const listeners = new Set();

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn({ isPlaying, isMuted });
    } catch {
      // Ignore subscriber error
    }
  });
}

export function subscribeBgMusic(callback) {
  listeners.add(callback);
  callback({ isPlaying, isMuted });
  return () => listeners.delete(callback);
}

export function getBgMusicState() {
  return { isPlaying, isMuted };
}

function getAudio() {
  if (typeof window === "undefined") return null;
  if (!audio) {
    audio = new Audio(bgTrack);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0;
  }
  return audio;
}

function clearFade() {
  if (fadeTimer) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
}

function fadeVolume(el, toVolume, durationMs = 900, onDone) {
  clearFade();
  const startVolume = el.volume;
  const diff = toVolume - startVolume;
  const steps = 18;
  const stepTime = Math.max(15, Math.floor(durationMs / steps));
  let currentStep = 0;

  fadeTimer = setInterval(() => {
    currentStep += 1;
    const progress = Math.min(1, currentStep / steps);
    el.volume = Math.min(1, Math.max(0, startVolume + diff * progress));

    if (progress >= 1) {
      clearFade();
      if (onDone) onDone();
    }
  }, stepTime);
}

export function pauseBgMusicImmediately() {
  clearFade();
  isPlaying = false;
  notifyListeners();

  if (audio) {
    try {
      audio.volume = 0;
      audio.pause();
    } catch {
      // Ignore audio pause error
    }
  }

  if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
    try {
      navigator.mediaSession.playbackState = "paused";
    } catch {
      // Ignore mediaSession error
    }
  }
}

export function startBgMusic() {
  if (isMuted) return;
  if (typeof document !== "undefined" && document.visibilityState === "hidden") {
    return;
  }

  const el = getAudio();
  if (!el) return;
  if (!el.paused && isPlaying) return;

  el.play()
    .then(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        pauseBgMusicImmediately();
        return;
      }
      isPlaying = true;
      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        try {
          navigator.mediaSession.playbackState = "playing";
        } catch {}
      }
      fadeVolume(el, TARGET_VOLUME, 1000);
      notifyListeners();
    })
    .catch(() => {
      isPlaying = false;
      notifyListeners();
    });
}

export function stopBgMusic() {
  pauseBgMusicImmediately();
}

export function toggleBgMusic() {
  if (isPlaying && !isMuted) {
    isMuted = true;
    localStorage.setItem("le14_music_muted", "true");
    pauseBgMusicImmediately();
  } else {
    isMuted = false;
    localStorage.setItem("le14_music_muted", "false");
    startBgMusic();
  }
  return { isPlaying, isMuted };
}

let autoStartBound = false;
export function initBgMusicAutoStart() {
  if (typeof window === "undefined" || autoStartBound) return;
  autoStartBound = true;

  const tryStart = () => {
    if (!isMuted && !isPlaying && document.visibilityState === "visible") {
      startBgMusic();
    }
    if (isPlaying || isMuted) {
      window.removeEventListener("pointerdown", tryStart, true);
      window.removeEventListener("touchstart", tryStart, true);
    }
  };

  window.addEventListener("pointerdown", tryStart, true);
  window.addEventListener("touchstart", tryStart, true);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden || document.visibilityState !== "visible") {
      pauseBgMusicImmediately();
    } else if (!isMuted) {
      startBgMusic();
    }
  });

  window.addEventListener("pagehide", pauseBgMusicImmediately);
  document.addEventListener("freeze", pauseBgMusicImmediately);
  window.addEventListener("blur", () => {
    if (document.hidden) {
      pauseBgMusicImmediately();
    }
  });
}