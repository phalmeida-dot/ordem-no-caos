/**
 * Global singleton that captures the `beforeinstallprompt` event as soon as
 * the browser fires it (typically once, very early). Without this, hooks
 * mounted later (e.g. when the user navigates to /instalar) miss the event
 * entirely and `canInstall` stays false forever.
 *
 * It also exposes a subscribe API so React hooks can re-render when the
 * event arrives or after the app gets installed.
 */

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Listener = () => void;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<Listener>();

const notify = () => listeners.forEach((l) => l());

export const initPWAInstallCapture = () => {
  if (typeof window === "undefined") return;

  // Already installed (running in standalone)?
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;
  if (standalone) {
    installed = true;
  }

  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    installed = true;
    deferredPrompt = null;
    notify();
  });
};

export const getDeferredPrompt = () => deferredPrompt;
export const isAppInstalled = () => installed;

export const subscribePWAInstall = (listener: Listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const triggerInstall = async (): Promise<boolean> => {
  if (!deferredPrompt) return false;
  try {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    notify();
    return outcome === "accepted";
  } catch {
    deferredPrompt = null;
    notify();
    return false;
  }
};
