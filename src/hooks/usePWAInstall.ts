import { useEffect, useState, useCallback } from "react";
import {
  getDeferredPrompt,
  isAppInstalled,
  subscribePWAInstall,
  triggerInstall,
} from "@/lib/pwa-install";

export const usePWAInstall = () => {
  const [, force] = useState(0);

  useEffect(() => {
    const unsub = subscribePWAInstall(() => force((n) => n + 1));
    return () => {
      unsub();
    };
  }, []);

  const isIOS = typeof navigator !== "undefined"
    && /iPad|iPhone|iPod/.test(navigator.userAgent)
    && !(window as unknown as { MSStream?: unknown }).MSStream;
  const isAndroid = typeof navigator !== "undefined" && /Android/.test(navigator.userAgent);
  const isSafari = typeof navigator !== "undefined"
    && /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

  const installed = isAppInstalled();
  const deferred = getDeferredPrompt();

  const install = useCallback(async () => {
    return triggerInstall();
  }, []);

  return {
    canInstall: !!deferred && !installed,
    isInstalled: installed,
    isIOS,
    isAndroid,
    isSafari,
    install,
  };
};
