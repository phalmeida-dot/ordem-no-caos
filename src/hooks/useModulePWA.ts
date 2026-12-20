/**
 * useModulePWA — manages a per-module PWA manifest on demand.
 *
 * Important: the manifest is **only** swapped after the user explicitly asks
 * to install a specific module (`prepareInstall`/`install`). Mounting this
 * hook does NOT touch the global manifest, so navigating to /instalar
 * doesn't break the install eligibility for the full app.
 *
 * The `beforeinstallprompt` event itself is captured globally by
 * `src/lib/pwa-install.ts` (set up in `main.tsx`) so the prompt is available
 * across all hook instances.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getDeferredPrompt,
  isAppInstalled,
  subscribePWAInstall,
  triggerInstall,
} from "@/lib/pwa-install";

export interface ModulePWAInfo {
  id: string;
  name: string;
  shortName: string;
  description: string;
  startUrl: string;
  themeColor?: string;
  backgroundColor?: string;
  icon?: string;
}

const DEFAULT_THEME = "#0f1218";

const buildManifestUrl = (mod: ModulePWAInfo) => {
  const manifest = {
    name: `${mod.name} · ONC`,
    short_name: mod.shortName,
    description: mod.description,
    start_url: mod.startUrl,
    scope: mod.startUrl,
    display: "standalone",
    orientation: "portrait",
    theme_color: mod.themeColor || DEFAULT_THEME,
    background_color: mod.backgroundColor || DEFAULT_THEME,
    icons: [
      { src: mod.icon || "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
      { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
    ],
  };
  return `data:application/manifest+json;charset=utf-8,${encodeURIComponent(JSON.stringify(manifest))}`;
};

const waitForHeadUpdate = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

let manifestRestoreFn: (() => void) | null = null;

const swapManifest = (mod: ModulePWAInfo) => {
  if (typeof document === "undefined") return;
  // Restore any previous swap before applying a new one.
  manifestRestoreFn?.();

  const link = document.querySelector('link[rel="manifest"]');
  const originalHref = link?.getAttribute("href") || null;

  const target = link || document.createElement("link");
  target.setAttribute("rel", "manifest");
  target.setAttribute("href", buildManifestUrl(mod));
  if (!link) document.head.appendChild(target);

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const originalTheme = themeMeta?.getAttribute("content") || null;
  if (mod.themeColor && themeMeta) {
    themeMeta.setAttribute("content", mod.themeColor);
  }

  const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  const originalAppleTitle = appleTitle?.getAttribute("content") || null;
  if (appleTitle) appleTitle.setAttribute("content", mod.shortName);

  manifestRestoreFn = () => {
    if (originalHref) target.setAttribute("href", originalHref);
    if (originalTheme && themeMeta) themeMeta.setAttribute("content", originalTheme);
    if (originalAppleTitle && appleTitle) appleTitle.setAttribute("content", originalAppleTitle);
    manifestRestoreFn = null;
  };
};

export const useModulePWA = (mod: ModulePWAInfo) => {
  const [activeModule, setActiveModule] = useState(mod);
  const [, force] = useState(0);
  const moduleRef = useRef(mod);

  useEffect(() => {
    moduleRef.current = mod;
    setActiveModule(mod);
  }, [mod]);

  useEffect(() => {
    const unsub = subscribePWAInstall(() => force((n) => n + 1));
    return () => {
      unsub();
    };
  }, []);

  const isIOS = useMemo(
    () =>
      typeof navigator !== "undefined" &&
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream,
    []
  );
  const isAndroid = useMemo(
    () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent),
    []
  );

  const installed = isAppInstalled();
  const deferred = getDeferredPrompt();

  const prepareInstall = useCallback(async (nextModule?: ModulePWAInfo) => {
    const target = nextModule ?? moduleRef.current;
    setActiveModule(target);
    swapManifest(target);
    await waitForHeadUpdate();
  }, []);

  const install = useCallback(
    async (nextModule?: ModulePWAInfo) => {
      await prepareInstall(nextModule);
      return triggerInstall();
    },
    [prepareInstall]
  );

  return {
    activeModule,
    canInstall: !!deferred && !installed,
    isInstalled: installed,
    isIOS,
    isAndroid,
    prepareInstall,
    install,
    setActiveModule,
  };
};
