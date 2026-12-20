export interface PensionProfile {
  id: string;
  user_id: string;
  cpf: string | null;
  birth_date: string | null;
  gender: string;
  regime: string;
  contribution_start_date: string | null;
  contribution_time_years: number;
  average_contrib_brl: number;
  private_pension_balance_brl: number;
  private_pension_monthly_contrib_brl: number;
  target_retirement_age: number;
  employer_match_pct: number;
  updated_at: string;
  created_at: string;
}

export interface PublicDataMatch {
  id: string;
  user_id: string;
  cpf: string | null;
  source: string;
  url_reference: string | null;
  description: string | null;
  last_checked: string;
  created_at: string;
}

export const REGIME_OPTIONS = [
  { value: 'RGPS', label: 'INSS (RGPS / CLT)' },
  { value: 'RPPS-União', label: 'RPPS – União (Servidor Federal)' },
  { value: 'RPPS-Estado', label: 'RPPS – Estado' },
  { value: 'RPPS-Município', label: 'RPPS – Município' },
  { value: 'RPC', label: 'RPC – Previdência Complementar' },
  { value: 'militar', label: 'Militar' },
  { value: 'outro', label: 'Outro' },
];

export const UF_OPTIONS = [
  "AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT",
  "PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"
];

export const TETO_INSS_2026 = 8510.73;
export const SALARIO_MINIMO_2026 = 1583.67;

// RPPS teto por UF (exemplo simplificado — servidores estaduais podem ter subtetos)
export const RPPS_TETO_UF: Record<string, number> = {
  "AC": 39717.57, "AL": 39717.57, "AM": 39717.57, "AP": 39717.57,
  "BA": 39717.57, "CE": 39717.57, "DF": 44008.52, "ES": 39717.57,
  "GO": 39717.57, "MA": 39717.57, "MG": 39717.57, "MS": 39717.57,
  "MT": 39717.57, "PA": 39717.57, "PB": 39717.57, "PE": 39717.57,
  "PI": 39717.57, "PR": 39717.57, "RJ": 39717.57, "RN": 39717.57,
  "RO": 39717.57, "RR": 39717.57, "RS": 39717.57, "SC": 39717.57,
  "SE": 39717.57, "SP": 39717.57, "TO": 39717.57,
};

/**
 * Project INSS (RGPS) benefit
 * Rule: 60% + 2% per year above 20 (male) / 15 (female)
 */
export function projectINSSBenefit(avgSalary: number, yearsContrib: number, gender: string): number {
  const minYears = gender === 'F' ? 15 : 20;
  const basePct = 0.60;
  const extraYears = Math.max(0, yearsContrib - minYears);
  const pct = Math.min(1, basePct + extraYears * 0.02);
  const cappedSalary = Math.min(avgSalary, TETO_INSS_2026);
  return cappedSalary * pct;
}

/**
 * RPPS benefit projection (simplified)
 * Pre-reform: integral salary up to sub-teto
 * Post-reform (EC 103): same RGPS formula for new entrants
 */
export function projectRPPSBenefit(avgSalary: number, yearsContrib: number, gender: string, uf: string): number {
  const teto = RPPS_TETO_UF[uf] || 39717.57;
  const minYears = gender === 'F' ? 15 : 20;
  const basePct = 0.60;
  const extraYears = Math.max(0, yearsContrib - minYears);
  const pctCalc = Math.min(1, basePct + extraYears * 0.02);
  const cappedSalary = Math.min(avgSalary, teto);
  return cappedSalary * pctCalc;
}

/**
 * Future value of recurring monthly contributions
 */
export function futureValue(monthlyContrib: number, annualRate: number, months: number): number {
  if (annualRate <= 0 || months <= 0) return monthlyContrib * months;
  const r = annualRate / 12;
  return monthlyContrib * ((Math.pow(1 + r, months) - 1) / r);
}

/**
 * Generate year-by-year projection data for charts
 */
export function generateProjectionData(profile: {
  currentAge: number;
  targetAge: number;
  privatePensionBalance: number;
  privateMonthlyContrib: number;
  employerMatchPct: number;
  annualRate: number;
}) {
  const { currentAge, targetAge, privatePensionBalance, privateMonthlyContrib, employerMatchPct, annualRate } = profile;
  const data = [];
  const totalMonthlyContrib = privateMonthlyContrib * (1 + employerMatchPct / 100);
  let balance = privatePensionBalance;
  const monthlyRate = annualRate / 12;

  for (let age = currentAge; age <= targetAge; age++) {
    data.push({
      idade: age,
      saldo: Math.round(balance),
      rendaMensal4pct: Math.round((balance * 0.04) / 12),
    });
    // Simulate 12 months
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + monthlyRate) + totalMonthlyContrib;
    }
  }
  return data;
}

/** Stock market investment profile definitions */
export const STOCK_PROFILES = [
  {
    key: 'conservative' as const,
    label: 'Conservador',
    desc: 'Renda fixa majoritária (70% RF + 30% RV). Foco em Tesouro Direto, CDBs e fundos imobiliários.',
    annualReturn: 0.09, // ~CDI + alpha
    volatility: '5-8% a.a.',
    color: 'hsl(var(--module-pension))',
  },
  {
    key: 'moderate' as const,
    label: 'Moderado',
    desc: 'Mix equilibrado (50% RF + 50% RV). Diversificação entre renda fixa, ações brasileiras e internacionais.',
    annualReturn: 0.12,
    volatility: '10-15% a.a.',
    color: 'hsl(var(--module-finance))',
  },
  {
    key: 'aggressive' as const,
    label: 'Agressivo',
    desc: 'Renda variável majoritária (20% RF + 80% RV). Ações growth, ETFs internacionais e crypto (5-10%).',
    annualReturn: 0.16,
    volatility: '18-30% a.a.',
    color: 'hsl(var(--module-liquidity))',
  },
] as const;

/**
 * Project stock market investment balance
 */
export function projectStockBalance(monthlyContrib: number, currentBalance: number, annualRate: number, years: number): number {
  const months = years * 12;
  const monthlyRate = annualRate / 12;
  let balance = currentBalance;
  for (let m = 0; m < months; m++) {
    balance = balance * (1 + monthlyRate) + monthlyContrib;
  }
  return balance;
}

/**
 * Generate comparison data for all approaches (INSS, private pension, stock profiles)
 */
export function generateComparisonProjection(profile: {
  currentAge: number;
  targetAge: number;
  privatePensionBalance: number;
  privateMonthlyContrib: number;
  employerMatchPct: number;
  annualRate: number;
}) {
  const { currentAge, targetAge, privatePensionBalance, privateMonthlyContrib, employerMatchPct, annualRate } = profile;
  const data = [];
  const totalMonthlyContrib = privateMonthlyContrib * (1 + employerMatchPct / 100);
  
  let balancePrivate = privatePensionBalance;
  let balanceConservative = privatePensionBalance;
  let balanceModerate = privatePensionBalance;
  let balanceAggressive = privatePensionBalance;
  
  const monthlyRatePrivate = annualRate / 12;
  const monthlyRateConservative = STOCK_PROFILES[0].annualReturn / 12;
  const monthlyRateModerate = STOCK_PROFILES[1].annualReturn / 12;
  const monthlyRateAggressive = STOCK_PROFILES[2].annualReturn / 12;

  for (let age = currentAge; age <= targetAge; age++) {
    data.push({
      idade: age,
      previdencia: Math.round(balancePrivate),
      conservador: Math.round(balanceConservative),
      moderado: Math.round(balanceModerate),
      agressivo: Math.round(balanceAggressive),
    });
    for (let m = 0; m < 12; m++) {
      balancePrivate = balancePrivate * (1 + monthlyRatePrivate) + totalMonthlyContrib;
      balanceConservative = balanceConservative * (1 + monthlyRateConservative) + totalMonthlyContrib;
      balanceModerate = balanceModerate * (1 + monthlyRateModerate) + totalMonthlyContrib;
      balanceAggressive = balanceAggressive * (1 + monthlyRateAggressive) + totalMonthlyContrib;
    }
  }
  return data;
}

/**
 * Compare INSS vs private pension projection
 */
export function comparePensions(profile: {
  avgSalary: number;
  yearsContrib: number;
  gender: string;
  targetAge: number;
  currentAge: number;
  privatePensionBalance: number;
  privateMonthlyContrib: number;
  employerMatchPct: number;
  annualRate: number;
  regime?: string;
  uf?: string;
}) {
  const {
    avgSalary, yearsContrib, gender, targetAge, currentAge,
    privatePensionBalance, privateMonthlyContrib, employerMatchPct, annualRate,
    regime, uf,
  } = profile;

  const remainingYears = Math.max(0, targetAge - currentAge);
  const totalYearsContrib = yearsContrib + remainingYears;

  // Choose benefit calculation based on regime
  let publicBenefit: number;
  if (regime?.startsWith('RPPS')) {
    publicBenefit = projectRPPSBenefit(avgSalary, totalYearsContrib, gender, uf || 'SP');
  } else {
    publicBenefit = projectINSSBenefit(avgSalary, totalYearsContrib, gender);
  }

  // Private pension projection
  const monthsToRetirement = remainingYears * 12;
  const totalMonthlyContrib = privateMonthlyContrib * (1 + employerMatchPct / 100);
  const futureBalance =
    privatePensionBalance * Math.pow(1 + annualRate / 12, monthsToRetirement) +
    futureValue(totalMonthlyContrib, annualRate, monthsToRetirement);
  const privateMonthlyIncome = (futureBalance * 0.04) / 12;

  // Stock projections
  const stockProjections = STOCK_PROFILES.map(p => {
    const bal = projectStockBalance(totalMonthlyContrib, privatePensionBalance, p.annualReturn, remainingYears);
    return {
      key: p.key,
      label: p.label,
      balance: bal,
      monthlyIncome: (bal * 0.04) / 12,
    };
  });

  return {
    inssBenefit: publicBenefit,
    totalYearsContrib,
    futureBalance,
    privateMonthlyIncome,
    totalMonthlyIncome: publicBenefit + privateMonthlyIncome,
    remainingYears,
    stockProjections,
  };
}

export function formatCPF(cpf: string): string {
  const digits = cpf.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function validateCPF(cpf: string): boolean {
  const digits = cpf.replace(/\D/g, '');
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(digits[i]) * (10 - i);
  let rem = (sum * 10) % 11;
  if (rem === 10) rem = 0;
  if (rem !== parseInt(digits[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(digits[i]) * (11 - i);
  rem = (sum * 10) % 11;
  if (rem === 10) rem = 0;
  return rem === parseInt(digits[10]);
}
