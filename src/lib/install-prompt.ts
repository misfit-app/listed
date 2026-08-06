/** Shared state for the mobile install prompt: dismissal storage + trigger event. */
import { isInAppBrowser, isMobile, isStandalone } from "@/lib/platform";

const DISMISS_KEY = "listed.install.dismissed_at";
const DISMISS_DAYS = 21;
export const INSTALL_TRIGGER_EVENT = "listed:install-trigger";

export function markInstallPromptDismissed() {
  try {
    window.localStorage.setItem(DISMISS_KEY, new Date().toISOString());
  } catch {
    /* storage unavailable */
  }
}

export function isInstallPromptSnoozed(): boolean {
  try {
    const stored = window.localStorage.getItem(DISMISS_KEY);
    if (!stored) return false;
    const dismissedAt = new Date(stored).getTime();
    if (Number.isNaN(dismissedAt)) return false;
    return Date.now() - dismissedAt < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/** True when the install prompt is allowed to appear at all on this device. */
export function isInstallPromptEligible(): boolean {
  return isMobile() && !isStandalone() && !isInAppBrowser() && !isInstallPromptSnoozed();
}

/** Called after a user successfully adds an item to a list. */
export function triggerInstallPrompt() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(INSTALL_TRIGGER_EVENT));
}
