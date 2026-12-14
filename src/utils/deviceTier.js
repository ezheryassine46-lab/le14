export function applyDevicePerformanceTier() {
  if (typeof window === "undefined" || typeof document === "undefined") return "full";

  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const lowCores = (navigator.hardwareConcurrency || 8) <= 4;
  const lowRam = (navigator.deviceMemory || 8) <= 4;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  const isLite = lowCores || lowRam || reducedMotion || (isAndroid && (navigator.hardwareConcurrency || 8) <= 6);
  const tier = isLite ? "lite" : "full";
  document.documentElement.dataset.perfTier = tier;
  return tier;
}

export function isLiteDevice() {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.perfTier === "lite";
}
