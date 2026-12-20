import { reformaTributariaBR, comparadorTributosJuros } from "@/lib/reforma-tributaria";
import { ArrowRight, CheckCircle2, AlertTriangle, Scale } from "lucide-react";
import { motion } from "framer-motion";

export default function ReformaTributariaTab() {
  const { tributosSubstituidos, novosTributos, principios } = reformaTributariaBR;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-2">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          ⚖️ Reforma Tributária — EC 132/2023 · LC 214/2025
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{reformaTributariaBR.descricaoGeral}</p>
        <div className="flex flex-wrap gap-2 mt-2">
          <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
            {reformaTributariaBR.referenciaLegal}
          </span>
          <span className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full font-medium">
            🕐 {reformaTributariaBR.dataVigenciaPrevista}
          </span>
        </div>
      </div>

      {/* Before → After */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Substituídos */}
        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
          className="bg-card border border-destructive/30 rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-bold text-destructive flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Tributos Substituídos (sistema antigo)
          </h4>
          {tributosSubstituidos.map((t, i) => (
            <div key={i} className="border-b border-border/50 last:border-0 pb-2 last:pb-0 space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">{t.nome}</span>
                <span className="text-[10px] bg-secondary text-muted-foreground px-1.5 py-0.5 rounded">{t.enteFederativo}</span>
              </div>
              <p className="text-[10px] text-muted-foreground">Base: {t.base}</p>
              <p className="text-[10px] text-muted-foreground/80">{t.observacoes}</p>
            </div>
          ))}
        </motion.div>

        {/* Novos */}
        <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
          className="bg-card border border-emerald-500/30 rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> Novos Tributos (IVA dual)
          </h4>
          {novosTributos.map((t, i) => (
            <div key={i} className="border-b border-border/50 last:border-0 pb-2 last:pb-0 space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">{t.nome}</span>
                <span className="text-[10px] bg-secondary text-muted-foreground px-1.5 py-0.5 rounded">{t.enteFederativo}</span>
              </div>
              <p className="text-[10px] text-muted-foreground">Base: {t.base}</p>
              <p className="text-[10px] text-muted-foreground/80">{t.observacoes}</p>
            </div>
          ))}

          <div className="mt-3 pt-3 border-t border-border">
            <p className="text-[10px] font-semibold text-foreground flex items-center gap-1">
              <ArrowRight className="w-3 h-3 text-emerald-500" /> Resumo da transição
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">
              PIS + Cofins → <strong>CBS</strong> · ICMS + ISS → <strong>IBS</strong> · IPI (parcial) → <strong>Imposto Seletivo</strong>
            </p>
          </div>
        </motion.div>
      </div>

      {/* Princípios */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-2">
        <h4 className="text-xs font-bold text-foreground">📐 Princípios do novo modelo</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {principios.map((p, i) => (
            <div key={i} className="flex gap-2 items-start">
              <CheckCircle2 className="w-3 h-3 text-primary mt-0.5 shrink-0" />
              <p className="text-[10px] text-muted-foreground leading-relaxed">{p}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Reflexos */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <h4 className="text-xs font-bold text-foreground">📊 Reflexos esperados</h4>
        {[
          { label: "Carga efetiva", text: reformaTributariaBR.reflexosCargaEfetiva },
          { label: "Complexidade", text: reformaTributariaBR.reflexosComplexidade },
          { label: "Setoriais", text: reformaTributariaBR.reflexosSetoriais },
        ].map((r, i) => (
          <div key={i} className="space-y-0.5">
            <p className="text-[10px] font-semibold text-foreground">{r.label}</p>
            <p className="text-[10px] text-muted-foreground leading-relaxed">{r.text}</p>
          </div>
        ))}
      </div>

      {/* Comparador BR × EUA */}
      <div className="bg-primary/5 border-2 border-primary/30 rounded-xl p-4 space-y-3">
        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Scale className="w-4 h-4 text-primary" /> Comparador: Modelo de Consumo BR × EUA
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {comparadorTributosJuros.map((c, i) => (
            <div key={i} className="rounded-lg p-3 bg-secondary/50 space-y-2">
              <p className="text-xs font-bold text-foreground">{c.pais === "Brasil" ? "🇧🇷" : "🇺🇸"} {c.pais}</p>
              <div className="space-y-1">
                <p className="text-[10px] font-semibold text-foreground">Carga sobre consumo</p>
                <p className="text-[10px] text-muted-foreground leading-relaxed">{c.cargaTributariaConsumo}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-semibold text-foreground">Modelo</p>
                <p className="text-[10px] text-muted-foreground leading-relaxed">{c.modeloConsumo}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-semibold text-foreground">Observações</p>
                <p className="text-[10px] text-muted-foreground leading-relaxed">{c.observacoesModelo}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
