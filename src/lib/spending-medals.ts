/**
 * Sistema de Medalhas de Gastos
 *
 * Calcula 12 medalhas temáticas baseadas em transações reais (não-virtuais)
 * dentro de um mês. Cada medalha tem nome temático, descrição e raridade.
 *
 * Princípios:
 * - Apenas despesas reais (is_virtual = false) entram no cálculo
 * - Medalhas são determinísticas: mesmas transações → mesmas medalhas
 * - "raridade" controla a cor/destaque na UI (common/rare/epic/legendary)
 */
export type MedalRarity = "common" | "rare" | "epic" | "legendary";

export interface Medal {
  id: string;
  name: string;
  emoji: string;
  description: string;
  detail: string; // descrição contextual (data, valor, etc.)
  rarity: MedalRarity;
}

interface Tx {
  id: string;
  type: string;
  amount: number | string;
  date: string;
  category_id?: string | null;
  is_virtual?: boolean | null;
  notes?: string | null;
  description?: string | null;
}

const fmtBRL = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const fmtDate = (d: string) => {
  const dt = new Date(d + "T12:00:00");
  return dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
};

/**
 * Computa medalhas para um conjunto de transações (já filtrado por mês alvo).
 * @param transactions Todas as transações do mês alvo
 * @param year Ano alvo
 * @param month1 Mês alvo (1-12)
 */
export function computeMonthMedals(
  transactions: Tx[],
  year: number,
  month1: number,
): Medal[] {
  const medals: Medal[] = [];

  // Filtra: apenas mês alvo, despesas reais (não-virtuais)
  const expenses = transactions.filter((t) => {
    if (t.type !== "expense") return false;
    if (t.is_virtual) return false;
    const d = new Date(t.date + "T12:00:00");
    return d.getFullYear() === year && d.getMonth() + 1 === month1;
  });

  const incomes = transactions.filter((t) => {
    if (t.type !== "income") return false;
    if (t.is_virtual) return false;
    const d = new Date(t.date + "T12:00:00");
    return d.getFullYear() === year && d.getMonth() + 1 === month1;
  });

  // Agrupa por dia (DD do mês)
  const byDay = new Map<number, { total: number; count: number; txs: Tx[] }>();
  const daysInMonth = new Date(year, month1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    byDay.set(d, { total: 0, count: 0, txs: [] });
  }
  for (const t of expenses) {
    const day = new Date(t.date + "T12:00:00").getDate();
    const b = byDay.get(day)!;
    b.total += Number(t.amount);
    b.count += 1;
    b.txs.push(t);
  }

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() + 1 === month1;
  const lastDayToConsider = isCurrentMonth ? today.getDate() : daysInMonth;

  // 1) DIA ZEN — dia sem nenhum gasto (no passado/hoje)
  const zenDays: number[] = [];
  for (let d = 1; d <= lastDayToConsider; d++) {
    if (byDay.get(d)!.count === 0) zenDays.push(d);
  }
  if (zenDays.length > 0) {
    medals.push({
      id: "zen",
      name: "Dia Zen",
      emoji: "🧘",
      description: "Dias sem nenhum gasto",
      detail: `${zenDays.length} ${zenDays.length === 1 ? "dia" : "dias"} de calmaria`,
      rarity: zenDays.length >= 10 ? "legendary" : zenDays.length >= 5 ? "epic" : "rare",
    });
  }

  // 2) DIA VERMELHO — dia de maior gasto
  let maxDay = 0;
  let maxVal = 0;
  for (let d = 1; d <= lastDayToConsider; d++) {
    const t = byDay.get(d)!.total;
    if (t > maxVal) { maxVal = t; maxDay = d; }
  }
  if (maxVal > 0) {
    medals.push({
      id: "red_day",
      name: "Dia Vermelho",
      emoji: "🔥",
      description: "Dia de maior despesa do mês",
      detail: `Dia ${String(maxDay).padStart(2, "0")} — ${fmtBRL(maxVal)}`,
      rarity: "common",
    });
  }

  // 3) DIA DO FORMIGUEIRO — mais transações em um único dia
  let busyDay = 0, busyCount = 0, busyTotal = 0;
  for (let d = 1; d <= lastDayToConsider; d++) {
    const b = byDay.get(d)!;
    if (b.count > busyCount) { busyCount = b.count; busyDay = d; busyTotal = b.total; }
  }
  if (busyCount >= 4) {
    medals.push({
      id: "anthill",
      name: "Formigueiro",
      emoji: "🐜",
      description: "Dia com mais lançamentos",
      detail: `Dia ${String(busyDay).padStart(2, "0")} — ${busyCount} compras`,
      rarity: busyCount >= 10 ? "epic" : "rare",
    });
  }

  // 4) STREAK DE ECONOMIA — sequência de dias consecutivos sem gastos
  let bestStreak = 0, curStreak = 0;
  for (let d = 1; d <= lastDayToConsider; d++) {
    if (byDay.get(d)!.count === 0) {
      curStreak++;
      if (curStreak > bestStreak) bestStreak = curStreak;
    } else curStreak = 0;
  }
  if (bestStreak >= 3) {
    medals.push({
      id: "streak",
      name: "Sequência Estoica",
      emoji: "⛓️",
      description: "Maior sequência sem gastos",
      detail: `${bestStreak} dias consecutivos`,
      rarity: bestStreak >= 14 ? "legendary" : bestStreak >= 7 ? "epic" : "rare",
    });
  }

  // 5) DIA MAIS BARATO — menor gasto não-zero do mês
  let cheapDay = 0, cheapVal = Infinity;
  for (let d = 1; d <= lastDayToConsider; d++) {
    const t = byDay.get(d)!.total;
    if (t > 0 && t < cheapVal) { cheapVal = t; cheapDay = d; }
  }
  if (cheapDay > 0 && cheapVal < Infinity) {
    medals.push({
      id: "frugal",
      name: "Centavo Sábio",
      emoji: "🪙",
      description: "Menor despesa em um dia (não-zero)",
      detail: `Dia ${String(cheapDay).padStart(2, "0")} — ${fmtBRL(cheapVal)}`,
      rarity: "common",
    });
  }

  // 6) FIM DE SEMANA SAGRADO — sábado+domingo sem gastos
  const weekendsZero: string[] = [];
  for (let d = 1; d <= lastDayToConsider; d++) {
    const dt = new Date(year, month1 - 1, d);
    if (dt.getDay() === 6 && d + 1 <= lastDayToConsider) {
      const sat = byDay.get(d)!;
      const sun = byDay.get(d + 1)!;
      if (sat.count === 0 && sun.count === 0) {
        weekendsZero.push(`${d}-${d + 1}/${month1}`);
      }
    }
  }
  if (weekendsZero.length > 0) {
    medals.push({
      id: "holy_weekend",
      name: "Fim de Semana Sagrado",
      emoji: "🕊️",
      description: "Sábados+domingos sem despesas",
      detail: `${weekendsZero.length}× no mês`,
      rarity: weekendsZero.length >= 3 ? "epic" : "rare",
    });
  }

  // 7) MARATONA DA TARJA PRETA — 5+ dias seguidos com gastos altos (>2x média)
  const totals = Array.from(byDay.values()).map((b) => b.total).filter((v) => v > 0);
  const avg = totals.length > 0 ? totals.reduce((s, v) => s + v, 0) / totals.length : 0;
  let highRun = 0, bestHighRun = 0;
  for (let d = 1; d <= lastDayToConsider; d++) {
    const t = byDay.get(d)!.total;
    if (avg > 0 && t > 2 * avg) {
      highRun++;
      if (highRun > bestHighRun) bestHighRun = highRun;
    } else highRun = 0;
  }
  if (bestHighRun >= 3) {
    medals.push({
      id: "blackout",
      name: "Maratona Tarja Preta",
      emoji: "💸",
      description: "Sequência de dias com gastos muito acima da média",
      detail: `${bestHighRun} dias seguidos`,
      rarity: "rare",
    });
  }

  // 8) DISCIPLINA SEMANAL — uma semana inteira (7 dias) com gasto < média
  const weeks: number[][] = [];
  for (let d = 1; d <= lastDayToConsider; d += 7) {
    const week: number[] = [];
    for (let i = 0; i < 7 && d + i <= lastDayToConsider; i++) {
      week.push(byDay.get(d + i)!.total);
    }
    if (week.length === 7) weeks.push(week);
  }
  const disciplinedWeeks = weeks.filter((w) => w.reduce((a, b) => a + b, 0) < avg * 7 * 0.7).length;
  if (disciplinedWeeks > 0 && avg > 0) {
    medals.push({
      id: "discipline",
      name: "Semana Disciplinada",
      emoji: "🎯",
      description: "Semanas com gasto 30% abaixo da média",
      detail: `${disciplinedWeeks} ${disciplinedWeeks === 1 ? "semana" : "semanas"}`,
      rarity: disciplinedWeeks >= 3 ? "epic" : "rare",
    });
  }

  // 9) BALANÇO POSITIVO — receitas > despesas no mês
  const totalIn = incomes.reduce((s, t) => s + Number(t.amount), 0);
  const totalOut = expenses.reduce((s, t) => s + Number(t.amount), 0);
  if (totalIn > totalOut && totalIn > 0) {
    const ratio = totalOut / totalIn;
    medals.push({
      id: "surplus",
      name: "Cofre em Pé",
      emoji: "🏦",
      description: "Receitas superam despesas",
      detail: `Sobrou ${fmtBRL(totalIn - totalOut)} (${((1 - ratio) * 100).toFixed(0)}%)`,
      rarity: ratio < 0.5 ? "legendary" : ratio < 0.7 ? "epic" : "rare",
    });
  }

  // 10) ALERTA VERMELHO — despesas > receitas
  if (totalOut > totalIn && totalIn > 0) {
    medals.push({
      id: "deficit",
      name: "Alerta Vermelho",
      emoji: "🚨",
      description: "Despesas excederam as receitas",
      detail: `Déficit de ${fmtBRL(totalOut - totalIn)}`,
      rarity: "rare",
    });
  }

  // 11) MICRO-GASTOS — 5+ transações abaixo de R$ 20 (vazamentos pequenos)
  const microTxs = expenses.filter((t) => Number(t.amount) > 0 && Number(t.amount) < 20);
  if (microTxs.length >= 5) {
    medals.push({
      id: "leaks",
      name: "Caça-Vazamentos",
      emoji: "💧",
      description: "Despesas pequenas que somam",
      detail: `${microTxs.length} micro-gastos = ${fmtBRL(microTxs.reduce((s, t) => s + Number(t.amount), 0))}`,
      rarity: microTxs.length >= 20 ? "epic" : "rare",
    });
  }

  // 12) GIGABOLETO — única despesa que sozinha representa >40% do mês
  if (totalOut > 0) {
    const giga = expenses.find((t) => Number(t.amount) / totalOut > 0.4);
    if (giga) {
      medals.push({
        id: "giga",
        name: "GigaBoleto",
        emoji: "🐘",
        description: "Uma despesa dominou o mês",
        detail: `${(giga.description || "").slice(0, 22)} — ${fmtBRL(Number(giga.amount))}`,
        rarity: "epic",
      });
    }
  }

  // 13) TRINTA NA LISTA — 30+ transações no mês
  if (expenses.length >= 30) {
    medals.push({
      id: "thirty",
      name: "Trinta na Lista",
      emoji: "📋",
      description: "Volume alto de lançamentos",
      detail: `${expenses.length} despesas registradas`,
      rarity: expenses.length >= 60 ? "epic" : "common",
    });
  }

  return medals;
}

export const RARITY_STYLES: Record<MedalRarity, { ring: string; bg: string; text: string; label: string }> = {
  common: { ring: "ring-slate-500/40", bg: "bg-slate-500/10", text: "text-slate-300", label: "Comum" },
  rare: { ring: "ring-sky-500/50", bg: "bg-sky-500/10", text: "text-sky-300", label: "Rara" },
  epic: { ring: "ring-violet-500/60", bg: "bg-violet-500/10", text: "text-violet-300", label: "Épica" },
  legendary: { ring: "ring-amber-500/70", bg: "bg-amber-500/10", text: "text-amber-300", label: "Lendária" },
};
