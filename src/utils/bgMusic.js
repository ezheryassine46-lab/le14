import bgTrack from "../assets/andriih-elegant-elegant-music-630207.mp3";

const TARGET_VOLUME = 0.28; // صوت هادئ في الخلفية بلا ما يغطي على صوت الإشعارات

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

function fadeVolume(el, toVolume, durationMs = 900, onDone) {
  if (fadeTimer) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
  const startVolume = el.volume;
  const diff = toVolume - startVolume;
  const steps = 20;
  const stepTime = Math.max(15, Math.floor(durationMs / steps));
  let currentStep = 0;

  fadeTimer = setInterval(() => {
    currentStep += 1;
    const progress = Math.min(1, currentStep / steps);
    el.volume = Math.min(1, Math.max(0, startVolume + diff * progress));

    if (progress >= 1) {
      clearInterval(fadeTimer);
      fadeTimer = null;
      if (onDone) onDone();
    }
  }, stepTime);
}

export function startBgMusic() {
  if (isMuted) return;
  const el = getAudio();
  if (!el) return;

  if (!el.paused && isPlaying) return;

  el.play()
    .then(() => {
      isPlaying = true;
      fadeVolume(el, TARGET_VOLUME, 1200);
      notifyListeners();
    })
    .catch(() => {
      isPlaying = false;
      notifyListeners();
    });
}

export function stopBgMusic() {
  const el = getAudio();
  isPlaying = false;
  notifyListeners();

  if (!el || el.paused) return;

  fadeVolume(el, 0, 450, () => {
    el.pause();
  });
}

export function toggleBgMusic() {
  if (isPlaying && !isMuted) {
    isMuted = true;
    localStorage.setItem("le14_music_muted", "true");
    stopBgMusic();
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
    if (!isMuted && !isPlaying) {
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
    if (document.hidden) {
      if (isPlaying) stopBgMusic();
    } else if (!isMuted) {
      startBgMusic();
    }
  });
}