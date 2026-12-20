/**
 * Barreira de rede. Qualquer pedido a outro endereço é recusado no próprio
 * aparelho, com uma resposta JSON, sem abrir conexão.
 */

const FLAG = "__oncOfflineGuard";

function resolveUrl(input: string): URL | null {
  try {
    return new URL(input, window.location.href);
  } catch {
    return null;
  }
}

export function isRemoteUrl(input: string): boolean {
  const url = resolveUrl(input);
  if (!url) return false;
  if (url.protocol === "blob:" || url.protocol === "data:") return false;
  if (url.protocol !== "http:" && url.protocol !== "https:") return true;
  // Caminho de função de servidor, mesmo se a variável de ambiente sumiu e a URL ficou relativa.
  if (url.pathname.includes("/functions/v1/")) return true;
  return url.origin !== window.location.origin;
}

function blockedResponse(url: string) {
  return new Response(
    JSON.stringify({
      error: "offline_only",
      message: "Ordem no Caos não acessa a rede. Este recurso fica indisponível.",
      url,
    }),
    {
      status: 503,
      statusText: "Offline Only",
      headers: { "Content-Type": "application/json" },
    },
  );
}

export function installOfflineNetworkGuard() {
  if (typeof window === "undefined") return;
  const w = window as Window & { [FLAG]?: boolean };
  if (w[FLAG]) return;
  w[FLAG] = true;

  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (isRemoteUrl(raw)) {
      console.warn("[ONC offline] pedido bloqueado:", raw);
      return Promise.resolve(blockedResponse(raw));
    }
    return nativeFetch(input, init);
  };

  const NativeWebSocket = window.WebSocket;
  window.WebSocket = new Proxy(NativeWebSocket, {
    construct(target, args, newTarget) {
      const raw = String(args[0]);
      if (isRemoteUrl(raw)) {
        throw new Error("WebSocket externo bloqueado no modo offline.");
      }
      return Reflect.construct(target, args, newTarget);
    },
  });

  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null,
  ) {
    (this as XMLHttpRequest & { __oncBlocked?: string }).__oncBlocked = isRemoteUrl(String(url))
      ? String(url)
      : undefined;
    return originalOpen.call(this, method, url, async ?? true, username, password);
  };
  XMLHttpRequest.prototype.send = function (body?: Document | XMLHttpRequestBodyInit | null) {
    const blocked = (this as XMLHttpRequest & { __oncBlocked?: string }).__oncBlocked;
    if (blocked) {
      throw new Error("XMLHttpRequest externo bloqueado no modo offline.");
    }
    return originalSend.call(this, body);
  };

  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const originalBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url: string | URL, data?: BodyInit | null) => {
      if (isRemoteUrl(String(url))) {
        console.warn("[ONC offline] sendBeacon bloqueado:", String(url));
        return false;
      }
      return originalBeacon(url, data);
    };
  }
}
