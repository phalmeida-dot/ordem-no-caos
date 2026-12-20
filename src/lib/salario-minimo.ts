// Salário mínimo vigente — atualizado automaticamente via cron em fevereiro de cada ano
// Fonte: Decreto do Governo Federal
// Última atualização: 01/01/2026 — Decreto nº 12.797/2025

export const SALARIO_MINIMO_BRL = 1621.00;

export const SM_20 = 20 * SALARIO_MINIMO_BRL;
export const SM_40 = 40 * SALARIO_MINIMO_BRL;

/** Formata valor BRL sem centavos */
export const fmtBRL = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0, maximumFractionDigits: 0 });

/** Retorna strings formatadas para uso em disclaimers */
export const getSMLimits = () => ({
  sm: fmtBRL(SALARIO_MINIMO_BRL),
  sm20: fmtBRL(SM_20),
  sm40: fmtBRL(SM_40),
});
