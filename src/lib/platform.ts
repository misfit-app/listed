/** Shared client-side environment detection used by the install prompt + banner. */

export type Platform = "android" | "ios" | "other";

function ua() {
  if (typeof navigator === "undefined") return "";
  return navigator.userAgent || "";
}

export function getPlatform(): Platform {
  const agent = ua();
  if (/Android/i.test(agent)) return "android";
  const isIOS =
    /iPhone|iPad|iPod/i.test(agent) ||
    // iPadOS 13+ reports as Macintosh with touch support.
    (/Macintosh/i.test(agent) &&
      typeof navigator !== "undefined" &&
      (navigator as Navigator & { maxTouchPoints?: number }).maxTouchPoints !== undefined &&
      ((navigator as Navigator & { maxTouchPoints?: number }).maxTouchPoints ?? 0) > 1);
  return isIOS ? "ios" : "other";
}

export function isMobile(): boolean {
  const platform = getPlatform();
  return platform === "android" || platform === "ios";
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const displayMode = window.matchMedia?.("(display-mode: standalone)").matches ?? false;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return displayMode || iosStandalone;
}

const IN_APP_SIGNATURES = [
  /Instagram/i,
  /musical_ly/i, // TikTok
  /BytedanceWebview/i,
  /Bytedance/i,
  /TikTok/i,
  /\bFBAN\b/i,
  /\bFBAV\b/i,
  /FB_IAB/i,
  /FBIOS/i,
];

export function isInAppBrowser(): boolean {
  const agent = ua();
  if (!agent) return false;
  return IN_APP_SIGNATURES.some((pattern) => pattern.test(agent));
}
