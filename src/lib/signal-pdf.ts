/**
 * PDF do dia — Sinais de Liquidez.
 * Consolida postura sugerida, fatores, ativos favorecidos e cenários numa página executiva.
 */
import {
  createStyledPDF, addSection, addText, addKeyValue, addDivider, addSpacer,
  addTable, finalizePDF, type PDFContext,
} from "./pdf-style";
import type {
  Stance, ActionPlan, SignalFactor, FavoredAsset,
} from "./signal-intelligence";
import { ASSET_STANCE_META } from "./signal-intelligence";
import type { DailyLiquiditySignal } from "@/types/liquidity-signals";

interface ScenarioLite {
  type: string;
  title: string;
  trigger: string;
  btcImpact: string;
  assetsImpact: string;
  posture: string;
}

interface Args {
  latest: DailyLiquiditySignal;
  previous?: DailyLiquiditySignal;
  stance: Stance;
  headline: string;
  oneLiner: string;
  plan: ActionPlan;
  factors: SignalFactor[];
  assets: FavoredAsset[];
  scenarios?: ScenarioLite[];
}

const STANCE_LABEL: Record<Stance, string> = {
  risk_on_full: "OFENSIVO — Aumentar risco com convicção",
  risk_on_gradual: "CONSTRUTIVO — Aumentar gradualmente",
  neutral_constructive: "NEUTRO+ — Manter, viés positivo",
  neutral_watchful: "NEUTRO — Aguardar confirmação",
  defensive_partial: "DEFENSIVO — Reduzir agressividade",
  defensive_full: "PROTEÇÃO — Caixa e hedge",
};

export function generateSignalDayPDF(args: Args): void {
  const { latest, previous, stance, headline, oneLiner, plan, factors, assets, scenarios } = args;
  const dateStr = new Date(latest.date + "T12:00:00").toLocaleDateString("pt-BR", {
    weekday: "long", day: "2-digit", month: "long", year: "numeric",
  });

  const ctx: PDFContext = createStyledPDF({
    title: "Relatório Macro do Dia",
    subtitle: `${dateStr} · Sinais de Liquidez · Postura sugerida pelo motor de decisão ONC`,
    module: "Sinais de Liquidez",
    orientation: "portrait",
  });

  // ============ Resposta executiva ============
  addSection(ctx, "Resposta do dia");
  addKeyValue(ctx, "Postura sugerida", STANCE_LABEL[stance], true);
  addKeyValue(ctx, "Headline", headline);
  addText(ctx, oneLiner, 10);
  addSpacer(ctx, 2);

  addKeyValue(ctx, "Regime de liquidez", String(latest.liquidity_regime ?? "—"));
  addKeyValue(ctx, "Risco macro", String(latest.macro_risk_regime ?? "—"));
  addKeyValue(ctx, "Sinal BTC", String(latest.btc_signal ?? "—"));
  addKeyValue(ctx, "Confiança do modelo", `${Math.round(Number(latest.confidence ?? 0) * 100)}%`);
  addKeyValue(ctx, "Preço BTC", `US$ ${Number(latest.btc_price_usd ?? 0).toLocaleString("en-US")}`);
  if (previous) {
    const delta = ((Number(latest.btc_price_usd) - Number(previous.btc_price_usd)) / Number(previous.btc_price_usd)) * 100;
    addKeyValue(ctx, "Variação BTC vs. dia anterior", `${delta >= 0 ? "+" : ""}${delta.toFixed(2)}%`);
  }
  addSpacer(ctx, 4);

  // ============ Plano operacional ============
  addSection(ctx, "Plano operacional");
  addText(ctx, "Favorecer:", 10, true);
  plan.favors.forEach(f => addText(ctx, `  •  ${f}`, 9.5));
  addSpacer(ctx, 2);
  addText(ctx, "Evitar:", 10, true);
  plan.avoid.forEach(a => addText(ctx, `  •  ${a}`, 9.5));
  addSpacer(ctx, 2);
  addKeyValue(ctx, "Gatilho de aumento", plan.upTrigger);
  addKeyValue(ctx, "Gatilho de redução", plan.downTrigger);
  addKeyValue(ctx, "Invalidação do cenário", plan.invalidation);
  addKeyValue(ctx, "Horizonte sugerido", plan.horizon);
  addSpacer(ctx, 4);

  // ============ Fatores que pesaram ============
  addSection(ctx, "Fatores que mais pesaram no sinal");
  addTable(ctx, {
    headers: ["Indicador", "Valor", "Direção", "Impacto", "Contrib."],
    rows: factors.map(f => [
      f.label,
      f.value,
      f.direction === "improving" ? "↑ Melhorando" : f.direction === "deteriorating" ? "↓ Piorando" : "→ Estável",
      f.impact === "positive" ? "Positivo" : f.impact === "negative" ? "Negativo" : "Neutro",
      `${f.contribution > 0 ? "+" : ""}${f.contribution}`,
    ]),
    colWidths: [45, 35, 38, 30, 32],
  });

  factors.slice(0, 4).forEach(f => addText(ctx, `${f.label}: ${f.reading}`, 9));
  addSpacer(ctx, 4);

  // ============ Ativos favorecidos ============
  addSection(ctx, "Ativos favorecidos no regime atual");
  addTable(ctx, {
    headers: ["Classe", "Postura", "Racional"],
    rows: assets.map(a => [
      `${a.emoji} ${a.label}`,
      ASSET_STANCE_META[a.stance].label,
      a.rationale,
    ]),
    colWidths: [50, 35, 95],
  });
  addSpacer(ctx, 4);

  // ============ Cenários ============
  if (scenarios && scenarios.length > 0) {
    addSection(ctx, "Cenários estruturados");
    scenarios.forEach(sc => {
      addText(ctx, sc.title, 10.5, true);
      addText(ctx, `Trigger: ${sc.trigger}`, 9);
      addText(ctx, `Impacto BTC: ${sc.btcImpact}`, 9);
      addText(ctx, `Outras classes: ${sc.assetsImpact}`, 9);
      addText(ctx, `Postura: ${sc.posture}`, 9);
      addSpacer(ctx, 2);
      addDivider(ctx);
    });
  }

  // ============ Disclaimer ============
  addSpacer(ctx, 4);
  addSection(ctx, "Aviso");
  addText(
    ctx,
    "Este relatório é uma ferramenta de inteligência macro derivada de indicadores de mercado em tempo real. " +
    "Não constitui recomendação personalizada de investimento, oferta ou solicitação de compra/venda de ativos. " +
    "Todas as decisões financeiras devem considerar o perfil individual de risco e objetivos de cada usuário.",
    8.5,
  );

  const filename = `sinais-liquidez-${latest.date}.pdf`;
  finalizePDF(ctx, filename);
}
