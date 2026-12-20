import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearBrowserCaches, ensureFreshBuild, shouldDisableServiceWorker } from "@/lib/app-version";

vi.stubGlobal("__APP_BUILD_ID__", "local-build");

describe("ensureFreshBuild", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    vi.restoreAllMocks();

    Object.defineProperty(window, "location", {
      configurable: true,
      value: {
        href: "https://example.com/auth",
        replace: vi.fn(),
      },
    });

    Object.defineProperty(window, "history", {
      configurable: true,
      value: {
        replaceState: vi.fn(),
      },
    });

    Object.defineProperty(window, "caches", {
      configurable: true,
      value: {
        keys: vi.fn().mockResolvedValue(["a", "b"]),
        delete: vi.fn().mockResolvedValue(true),
      },
    });

    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        getRegistrations: vi.fn().mockResolvedValue([{ unregister: vi.fn().mockResolvedValue(true) }]),
      },
    });
  });

  it("não recarrega quando a build atual já é a mais recente", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ buildId: "local-build" }),
      })
    );

    const reloaded = await ensureFreshBuild();

    expect(reloaded).toBe(false);
    expect(window.location.replace).not.toHaveBeenCalled();
  });

  it("limpa caches e recarrega quando detecta build remota mais nova", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ buildId: "remote-build" }),
      })
    );

    const reloaded = await ensureFreshBuild();

    expect(reloaded).toBe(true);
    expect(navigator.serviceWorker.getRegistrations).toHaveBeenCalled();
    expect(window.caches.keys).toHaveBeenCalled();
    expect(window.location.replace).toHaveBeenCalledTimes(1);
    expect(String(vi.mocked(window.location.replace).mock.calls[0][0])).toContain("https://example.com/auth");
    expect(String(vi.mocked(window.location.replace).mock.calls[0][0])).toContain("v=remote-build");
  });

  it("remove os parâmetros de atualização quando a build correta já carregou", async () => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: {
        href: "https://example.com/auth?v=local-build&refresh=1&sw-reset=1",
        replace: vi.fn(),
      },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ buildId: "local-build" }),
      })
    );

    const reloaded = await ensureFreshBuild();

    expect(reloaded).toBe(false);
    expect(window.history.replaceState).toHaveBeenCalledWith({}, "", "https://example.com/auth");
  });

  it("desativa service worker em localhost/preview", () => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: {
        href: "http://localhost:8080/",
        hostname: "localhost",
        replace: vi.fn(),
      },
    });

    expect(shouldDisableServiceWorker()).toBe(true);
  });

  it("limpa marcadores de bootstrap ao limpar caches", async () => {
    localStorage.setItem("onc-bootstrap-build", "old");
    sessionStorage.setItem("onc-bootstrap-reloaded", "1");

    await clearBrowserCaches();

    expect(localStorage.getItem("onc-bootstrap-build")).toBeNull();
    expect(sessionStorage.getItem("onc-bootstrap-reloaded")).toBeNull();
  });

  it("não desativa service worker em domínio publicado", () => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: {
        href: "https://phalmeida-dot.github.io/ordem-no-caos/",
        hostname: "phalmeida-dot.github.io/ordem-no-caos",
        replace: vi.fn(),
      },
    });

    expect(shouldDisableServiceWorker()).toBe(false);
  });
});
