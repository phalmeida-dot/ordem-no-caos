export interface HouseholdProfile {
  id: string;
  user_id: string;
  family_members_count: number;
  employment_type: string;
  main_country: string;
  monthly_income_brl: number;
  monthly_income_usd: number;
  net_worth_brl: number;
  net_worth_usd: number;
  tax_regime_br: string;
  tax_regime_us: string | null;
  wealth_class: string | null;
  wealth_badge: string | null;
  last_updated: string;
  created_at: string;
}

export interface ElbahSnapshot {
  id: string;
  user_id: string;
  date: string;
  assets_brl: number;
  assets_usd: number;
  liabilities_brl: number;
  liabilities_usd: number;
  incomes_brl: number;
  incomes_usd: number;
  notes: string | null;
  created_at: string;
}

export type EmploymentType = 'CLT' | 'servidor' | 'autônomo' | 'PJ' | 'misto' | 'aposentado' | 'estudante' | 'desempregado';
export type MainCountry = 'BR' | 'US' | 'ambos';
export type TaxRegimeBR = 'simplificado' | 'completa' | 'presumido' | 'real';

export const EMPLOYMENT_OPTIONS: { value: EmploymentType; label: string }[] = [
  { value: 'CLT', label: 'CLT' },
  { value: 'servidor', label: 'Servidor Público' },
  { value: 'autônomo', label: 'Autônomo' },
  { value: 'PJ', label: 'Pessoa Jurídica (PJ)' },
  { value: 'misto', label: 'Misto' },
  { value: 'aposentado', label: 'Aposentado' },
  { value: 'estudante', label: 'Estudante' },
  { value: 'desempregado', label: 'Desempregado' },
];

export const COUNTRY_OPTIONS: { value: MainCountry; label: string }[] = [
  { value: 'BR', label: '🇧🇷 Brasil' },
  { value: 'US', label: '🇺🇸 Estados Unidos' },
  { value: 'ambos', label: '🌎 Ambos' },
];

export const TAX_REGIME_BR_OPTIONS: { value: TaxRegimeBR; label: string }[] = [
  { value: 'simplificado', label: 'Simplificado' },
  { value: 'completa', label: 'Declaração Completa' },
  { value: 'presumido', label: 'Lucro Presumido' },
  { value: 'real', label: 'Lucro Real' },
];

export function classifyWealth(monthlyIncomeBrl: number, netWorthBrl: number) {
  if (netWorthBrl < 0 || monthlyIncomeBrl < 2000) return { class: 'pobreza', badge: 'Sobrevivente' };
  if (netWorthBrl < 50000) return { class: 'vulnerável', badge: 'Resiliente' };
  if (netWorthBrl < 300000) return { class: 'classe média baixa', badge: 'Formiga' };
  if (netWorthBrl < 1000000) return { class: 'classe média', badge: 'Construtor' };
  if (netWorthBrl < 5000000) return { class: 'classe alta', badge: 'Independente' };
  if (netWorthBrl < 20000000) return { class: 'alta renda', badge: 'Acumulador' };
  return { class: 'ultra', badge: 'Elite Estratégica' };
}

export const BADGE_COLORS: Record<string, string> = {
  'Sobrevivente': 'from-red-500 to-red-700',
  'Resiliente': 'from-orange-400 to-orange-600',
  'Formiga': 'from-yellow-400 to-yellow-600',
  'Construtor': 'from-emerald-400 to-emerald-600',
  'Independente': 'from-cyan-400 to-cyan-600',
  'Acumulador': 'from-blue-400 to-blue-600',
  'Elite Estratégica': 'from-amber-300 to-amber-500',
};
