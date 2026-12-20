const VERSION_ENDPOINT = "/version.json";
const RELOAD_STATE_KEY = "onc-build-reload-state";
const MAX_RELOAD_ATTEMPTS = 3;
const RELOAD_RESET_WINDOW_MS = 30_000;
const BOOTSTRAP_BUILD_KEY = "onc-bootstrap-build";
const BOOTSTRAP_GUARD_KEY = "onc-bootstrap-reloaded";

type ReloadState = {
  attempts: number;
  lastAttemptAt: number;
  targetBuildId: string;
};

const getCurrentBuildId = () => __APP_BUILD_ID__;

const isPreviewHost = () => {
  if (typeof window === "undefined") return false;

  const { hostname } = window.location;
  return (
    hostname.includes("id-preview--") ||
    hostname.includes("localhost") ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  );
};

const isEmbeddedContext = () => {
  if (typeof window === "undefined") return false;

  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

export const shouldDisableServiceWorker = () => isPreviewHost() || isEmbeddedContext();

const fetchLatestBuildId = async () => {
  try {
    const response = await fetch(`${VERSION_ENDPOINT}?t=${Date.now()}`, {
      cache: "no-store",
      headers: {
        "cache-control": "no-cache, no-store, must-revalidate",
        pragma: "no-cache",
      },
    });

    if (!response.ok) return null;

    const data = (await response.json()) as { buildId?: string };
    return data.buildId ?? null;
  } catch {
    return null;
  }
};

const readReloadState = (): ReloadState | null => {
  try {
    const raw = sessionStorage.getItem(RELOAD_STATE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<ReloadState>;
    if (
      typeof parsed.targetBuildId !== "string" ||
      typeof parsed.attempts !== "number" ||
      typeof parsed.lastAttemptAt !== "number"
    ) {
      return null;
    }

    return {
      attempts: parsed.attempts,
      lastAttemptAt: parsed.lastAttemptAt,
      targetBuildId: parsed.targetBuildId,
    };
  } catch {
    return null;
  }
};

const clearReloadState = () => {
  sessionStorage.removeItem(RELOAD_STATE_KEY);
};

const persistReloadState = (state: ReloadState) => {
  sessionStorage.setItem(RELOAD_STATE_KEY, JSON.stringify(state));
};

const syncUrlWithResolvedBuild = (currentBuildId: string) => {
  const url = new URL(window.location.href);
  const requestedBuildId = url.searchParams.get("v");

  if (requestedBuildId !== currentBuildId) return;

  url.searchParams.delete("v");
  url.searchParams.delete("refresh");
  url.searchParams.delete("sw-reset");
  window.history.replaceState({}, "", url.toString());
  clearReloadState();
};

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export const clearBrowserCaches = async () => {
  const jobs: Promise<unknown>[] = [];

  if ("serviceWorker" in navigator) {
    jobs.push(
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.allSettled(
            registrations.map(async (registration) => {
              // Avisa o SW (waiting/installing) para pular waiting antes do unregister.
              try { registration.waiting?.postMessage({ type: "SKIP_WAITING" }); } catch {}
              try { registration.installing?.postMessage({ type: "SKIP_WAITING" }); } catch {}
              return registration.unregister();
            })
          )
        )
    );
  }

  if ("caches" in window) {
    jobs.push(
      caches.keys().then((keys) => Promise.allSettled(keys.map((key) => caches.delete(key))))
    );
  }

  await Promise.allSettled(jobs);

  try {
    localStorage.removeItem(BOOTSTRAP_BUILD_KEY);
    sessionStorage.removeItem(BOOTSTRAP_GUARD_KEY);
  } catch {
    // ignore storage cleanup failures
  }
};

const reloadWithCacheBust = async (targetBuildId: string) => {
  const now = Date.now();
  const previousState = readReloadState();
  const shouldResetAttempts =
    !previousState ||
    previousState.targetBuildId !== targetBuildId ||
    now - previousState.lastAttemptAt > RELOAD_RESET_WINDOW_MS;

  if (!shouldResetAttempts && previousState.attempts >= MAX_RELOAD_ATTEMPTS) {
    clearReloadState();
    return false;
  }

  const nextState: ReloadState = {
    attempts: shouldResetAttempts ? 1 : previousState.attempts + 1,
    lastAttemptAt: now,
    targetBuildId,
  };

  persistReloadState(nextState);

  const url = new URL(window.location.href);
  url.searchParams.set("v", targetBuildId);
  url.searchParams.set("refresh", String(now));
  url.searchParams.set("sw-reset", String(nextState.attempts));

  await wait(nextState.attempts > 1 ? 150 : 0);
  window.location.replace(url.toString());
  return true;
};

export const ensureFreshBuild = async () => {
  if (typeof window === "undefined") return false;

  const currentBuildId = getCurrentBuildId();
  syncUrlWithResolvedBuild(currentBuildId);

  const latestBuildId = await fetchLatestBuildId();

  if (!latestBuildId || latestBuildId === currentBuildId) {
    clearReloadState();
    return false;
  }

  await clearBrowserCaches();
  return reloadWithCacheBust(latestBuildId);
};
