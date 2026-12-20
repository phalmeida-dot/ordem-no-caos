const LAST_MODULE_PATH_KEY = "onc-last-module-path-v2";
export const HUB_PATH = "/hub";

const VALID_MODULE_ROOT_PATHS = new Set([
  "/ordem-financeira",
  "/tributos-juros",
  "/sinais-liquidez",
  "/previdencias",
  "/aquisicoes",
  "/vault",
  "/forum",
  "/materias",
  "/tarefas",
  "/viagens",
  "/raio-x-automotivo",
  "/raio-x-motociclismo",
  "/lides-processos",
  "/saude",
  "/eletronicos",
  "/news-flood",
  "/consumidor-consciente",
  "/conselho-mestres",
]);

const IGNORED_ROOT_PATHS = new Set(["/", HUB_PATH, "/auth", "/manual", "/sobre", "/admin"]);

export const getModuleRootPath = (pathname: string) => {
  if (!pathname.startsWith("/")) return null;

  const [firstSegment] = pathname.split("/").filter(Boolean);
  if (!firstSegment) return null;

  const rootPath = `/${firstSegment}`;

  if (IGNORED_ROOT_PATHS.has(rootPath)) return null;
  if (!VALID_MODULE_ROOT_PATHS.has(rootPath)) return null;

  return rootPath;
};

export const rememberModulePath = (pathname: string) => {
  if (typeof window === "undefined") return;

  const rootPath = getModuleRootPath(pathname);
  if (!rootPath) return;

  window.localStorage.setItem(LAST_MODULE_PATH_KEY, rootPath);
};

export const getPreferredEntryPath = () => {
  if (typeof window === "undefined") return HUB_PATH;

  window.localStorage.removeItem(LAST_MODULE_PATH_KEY);
  return HUB_PATH;
};
