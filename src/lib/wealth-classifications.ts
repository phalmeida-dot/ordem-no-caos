// ========== 3 Wealth Classification Systems ==========

// 1. ONC System (existing badges)
export function classifyONC(monthlyIncomeBrl: number, netWorthBrl: number) {
  if (netWorthBrl < 0 || monthlyIncomeBrl < 2000) return { level: 'Sobrevivente', class: 'pobreza', color: 'from-red-500 to-red-700', emoji: '🔴' };
  if (netWorthBrl < 50000) return { level: 'Resiliente', class: 'vulnerável', color: 'from-orange-400 to-orange-600', emoji: '🟠' };
  if (netWorthBrl < 300000) return { level: 'Formiga', class: 'classe média baixa', color: 'from-yellow-400 to-yellow-600', emoji: '🟡' };
  if (netWorthBrl < 1000000) return { level: 'Construtor', class: 'classe média', color: 'from-emerald-400 to-emerald-600', emoji: '🟢' };
  if (netWorthBrl < 5000000) return { level: 'Independente', class: 'classe alta', color: 'from-cyan-400 to-cyan-600', emoji: '🔵' };
  if (netWorthBrl < 20000000) return { level: 'Acumulador', class: 'alta renda', color: 'from-blue-400 to-blue-600', emoji: '💎' };
  return { level: 'Elite Estratégica', class: 'ultra', color: 'from-amber-300 to-amber-500', emoji: '👑' };
}

export const ONC_ALL_LEVELS = [
  { level: 'Sobrevivente', class: 'pobreza', emoji: '🔴', range: 'Patrimônio negativo ou renda < R$ 2.000', desc: 'Endividado ou renda insuficiente para necessidades básicas' },
  { level: 'Resiliente', class: 'vulnerável', emoji: '🟠', range: 'Patrimônio até R$ 50 mil', desc: 'Começa a acumular, mas vulnerável a imprevistos' },
  { level: 'Formiga', class: 'classe média baixa', emoji: '🟡', range: 'R$ 50 mil – R$ 300 mil', desc: 'Construindo reserva, disciplina financeira crescente' },
  { level: 'Construtor', class: 'classe média', emoji: '🟢', range: 'R$ 300 mil – R$ 1 milhão', desc: 'Patrimônio sólido, diversificação de investimentos' },
  { level: 'Independente', class: 'classe alta', emoji: '🔵', range: 'R$ 1 milhão – R$ 5 milhões', desc: 'Independência financeira, renda passiva relevante' },
  { level: 'Acumulador', class: 'alta renda', emoji: '💎', range: 'R$ 5 milhões – R$ 20 milhões', desc: 'Grande patrimônio, estratégias sofisticadas' },
  { level: 'Elite Estratégica', class: 'ultra', emoji: '👑', range: 'Acima de R$ 20 milhões', desc: 'Ultra high net worth, legado e governança patrimonial' },
];

// 2. IBGE Classification (based on family income per capita)
const SM_2026 = 1583.67;

export function classifyIBGE(monthlyFamilyIncomeBrl: number, familyMembersCount: number) {
  const perCapita = monthlyFamilyIncomeBrl / Math.max(familyMembersCount, 1);
  const smMultiple = perCapita / SM_2026;

  if (smMultiple <= 0.25) return { class: 'E', label: 'Classe E', desc: 'Até ¼ SM per capita', color: 'text-red-500', pct: '~25% da pop.' };
  if (smMultiple <= 0.5) return { class: 'D', label: 'Classe D', desc: '¼ a ½ SM per capita', color: 'text-orange-500', pct: '~25% da pop.' };
  if (smMultiple <= 1) return { class: 'C2', label: 'Classe C2', desc: '½ a 1 SM per capita', color: 'text-yellow-500', pct: '~20% da pop.' };
  if (smMultiple <= 2) return { class: 'C1', label: 'Classe C1', desc: '1 a 2 SM per capita', color: 'text-emerald-500', pct: '~15% da pop.' };
  if (smMultiple <= 3) return { class: 'B2', label: 'Classe B2', desc: '2 a 3 SM per capita', color: 'text-cyan-500', pct: '~8% da pop.' };
  if (smMultiple <= 5) return { class: 'B1', label: 'Classe B1', desc: '3 a 5 SM per capita', color: 'text-blue-500', pct: '~4% da pop.' };
  return { class: 'A', label: 'Classe A', desc: 'Acima de 5 SM per capita', color: 'text-amber-500', pct: '~3% da pop.' };
}

export const IBGE_ALL_LEVELS = [
  { class: 'E', label: 'Classe E', desc: 'Até ¼ SM per capita (até R$ 396)', color: 'text-red-500', pct: '~25% da pop.' },
  { class: 'D', label: 'Classe D', desc: '¼ a ½ SM per capita (R$ 396–792)', color: 'text-orange-500', pct: '~25% da pop.' },
  { class: 'C2', label: 'Classe C2', desc: '½ a 1 SM per capita (R$ 792–1.584)', color: 'text-yellow-500', pct: '~20% da pop.' },
  { class: 'C1', label: 'Classe C1', desc: '1 a 2 SM per capita (R$ 1.584–3.167)', color: 'text-emerald-500', pct: '~15% da pop.' },
  { class: 'B2', label: 'Classe B2', desc: '2 a 3 SM per capita (R$ 3.167–4.751)', color: 'text-cyan-500', pct: '~8% da pop.' },
  { class: 'B1', label: 'Classe B1', desc: '3 a 5 SM per capita (R$ 4.751–7.918)', color: 'text-blue-500', pct: '~4% da pop.' },
  { class: 'A', label: 'Classe A', desc: 'Acima de 5 SM per capita (> R$ 7.918)', color: 'text-amber-500', pct: '~3% da pop.' },
];

// 3. Influencers de Finanças — 12 Levels (based on individual monthly income)
export interface FALevel {
  level: number;
  label: string;
  name: string;
  desc: string;
  range: string;
  emoji: string;
  color: string;
}

export function classifyFlavioAugusto(monthlyIndividualIncomeBrl: number): FALevel {
  if (monthlyIndividualIncomeBrl <= 1500) return { level: 1, name: 'Miséria', label: 'Nível 1 — Miséria', desc: 'Renda insuficiente para necessidades básicas', range: 'Até R$ 1.500/mês', emoji: '1️⃣', color: 'text-red-600' };
  if (monthlyIndividualIncomeBrl <= 5000) return { level: 2, name: 'Pobre', label: 'Nível 2 — Pobre', desc: 'Cobre necessidades básicas, sem folga', range: 'R$ 1.500–5.000/mês', emoji: '2️⃣', color: 'text-red-500' };
  if (monthlyIndividualIncomeBrl <= 10000) return { level: 3, name: 'Pobre Gold', label: 'Nível 3 — Pobre Gold', desc: 'Algum conforto, mas sem reservas', range: 'R$ 5.000–10.000/mês', emoji: '3️⃣', color: 'text-orange-500' };
  if (monthlyIndividualIncomeBrl <= 20000) return { level: 4, name: 'Pobre Premium', label: 'Nível 4 — Pobre Premium', desc: 'Conforto razoável, início de investimentos', range: 'R$ 10.000–20.000/mês', emoji: '4️⃣', color: 'text-orange-400' };
  if (monthlyIndividualIncomeBrl <= 30000) return { level: 5, name: 'Classe Média Baixa', label: 'Nível 5 — Classe Média Baixa', desc: 'Boa qualidade de vida, começa a acumular', range: 'R$ 20.000–30.000/mês', emoji: '5️⃣', color: 'text-yellow-500' };
  if (monthlyIndividualIncomeBrl <= 50000) return { level: 6, name: 'Classe Média', label: 'Nível 6 — Classe Média', desc: 'Conforto real, diversificação de investimentos', range: 'R$ 30.000–50.000/mês', emoji: '6️⃣', color: 'text-yellow-400' };
  if (monthlyIndividualIncomeBrl <= 100000) return { level: 7, name: 'Classe Média Alta', label: 'Nível 7 — Classe Média Alta', desc: 'Alto padrão de vida, renda passiva crescente', range: 'R$ 50.000–100.000/mês', emoji: '7️⃣', color: 'text-emerald-500' };
  if (monthlyIndividualIncomeBrl <= 500000) return { level: 8, name: 'Rico de Entrada', label: 'Nível 8 — Rico de Entrada', desc: 'Patrimônio significativo, liberdade financeira', range: 'R$ 100.000–500.000/mês', emoji: '8️⃣', color: 'text-cyan-500' };
  if (monthlyIndividualIncomeBrl <= 1000000) return { level: 9, name: 'Rico Gold', label: 'Nível 9 — Rico Gold', desc: 'Grande patrimônio, vida independente do trabalho', range: 'R$ 500.000–1M/mês', emoji: '9️⃣', color: 'text-blue-500' };
  if (monthlyIndividualIncomeBrl <= 5000000) return { level: 10, name: 'Multimilionário', label: 'Nível 10 — Multimilionário', desc: 'Múltiplos negócios ou patrimônio milionário', range: 'R$ 1M–5M/mês', emoji: '🔟', color: 'text-blue-400' };
  if (monthlyIndividualIncomeBrl <= 10000000) return { level: 11, name: 'Super Rico', label: 'Nível 11 — Super Rico', desc: 'Top 0,01%, influência econômica', range: 'R$ 5M–10M/mês', emoji: '💎', color: 'text-purple-500' };
  return { level: 12, name: 'Bilionário', label: 'Nível 12 — Bilionário', desc: 'Patrimônio bilionário, legado geracional', range: 'Acima de R$ 10M/mês', emoji: '👑', color: 'text-amber-400' };
}

export const FA_ALL_LEVELS: FALevel[] = Array.from({ length: 12 }, (_, i) => {
  const thresholds = [1500, 5000, 10000, 20000, 30000, 50000, 100000, 500000, 1000000, 5000000, 10000000, Infinity];
  return classifyFlavioAugusto(thresholds[i]);
});
