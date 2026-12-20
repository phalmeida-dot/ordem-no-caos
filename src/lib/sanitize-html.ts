import DOMPurify from "dompurify";
import type { Config as DOMPurifyConfig } from "dompurify";

/**
 * Sanitização centralizada de HTML (Upgrade 02 — Fase 1, item 5).
 * Allowlist estrita para conteúdo de documentos/impressão: sem scripts,
 * sem iframes de terceiros, sem handlers inline, sem javascript: URLs.
 */
const PRINT_CONFIG: DOMPurifyConfig = {
  ALLOWED_TAGS: [
    "a", "abbr", "b", "blockquote", "br", "code", "div", "dl", "dt", "dd", "em",
    "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i", "img", "li", "ol", "p", "pre",
    "section", "span", "strong", "sub", "sup", "table", "tbody", "td", "th",
    "thead", "tr", "u", "ul", "article", "header", "footer", "figure", "figcaption",
  ],
  ALLOWED_ATTR: ["href", "src", "alt", "title", "class", "style", "colspan", "rowspan"],
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
  FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "button", "link", "meta"],
  FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover", "srcset"],
};

export function sanitizeHtml(dirty: string): string {
  return String(DOMPurify.sanitize(dirty, { ...PRINT_CONFIG, RETURN_TRUSTED_TYPE: false }));
}

/**
 * Imprime HTML em iframe isolado SEM scripts (sandbox vazio = scripts bloqueados).
 * Substitui o padrão antigo de window.open + document.write com conteúdo
 * potencialmente não confiável. O conteúdo é sempre sanitizado antes.
 */
export function printHtmlSafely(title: string, html: string, css = ""): void {
  const safeBody = sanitizeHtml(html);
  const doc = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"/><title>${title
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</title><style>${css}</style></head><body>${safeBody}</body></html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("sandbox", "");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => iframe.remove(), 60_000);
    }
  };
  iframe.srcdoc = doc;
}
