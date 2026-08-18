import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

let inFlight: Promise<User | null> | null = null;

/**
 * Returns the current user, silently creating an anonymous session when there
 * is none. Concurrent callers share a single sign-in request.
 */
export async function ensureAnonymousSession(): Promise<User | null> {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user) return data.session.user;

  if (!inFlight) {
    inFlight = supabase.auth
      .signInAnonymously()
      .then(({ data: created, error }) => {
        if (error) {
          console.error("[anon] sign-in failed", error.message);
          return null;
        }
        return created.user ?? null;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}

const PENDING_SHARE_KEY = "listed.pendingShare";
const BANNER_KEY = "listed.anonBannerDismissed";

export function setPendingShare(listId: string) {
  try {
    window.sessionStorage.setItem(PENDING_SHARE_KEY, listId);
  } catch {
    /* storage unavailable */
  }
}

export function takePendingShare(): string | null {
  try {
    const value = window.sessionStorage.getItem(PENDING_SHARE_KEY);
    if (value) window.sessionStorage.removeItem(PENDING_SHARE_KEY);
    return value;
  } catch {
    return null;
  }
}

export function isAnonBannerDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(BANNER_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissAnonBanner() {
  try {
    window.sessionStorage.setItem(BANNER_KEY, "1");
  } catch {
    /* storage unavailable */
  }
}
