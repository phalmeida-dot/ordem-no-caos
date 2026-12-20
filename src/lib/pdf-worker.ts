import { pdfjs } from "react-pdf";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

/**
 * Worker do pdf.js servido pelo próprio app, na mesma versão da API.
 * Não usa CDN.
 */
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export const pdfWorkerReady = true;
export const pdfWorkerVersion = pdfjs.version;
