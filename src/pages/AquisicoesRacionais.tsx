import { useState, useEffect, useMemo } from "react";
import { ShoppingCart, Plus, Trash2, History, Sparkles, Loader2, Info } from "lucide-react";
import { InfoTooltip, DigaMais } from "@/components/InfoTooltip";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  type PurchaseDecision,
  type NeedLevel,
  NEED_LEVELS,
  evaluatePurchase,
} from "@/lib/purchase";
import { RytenbandLessons } from "@/components/RytenbandLessons";

const fmt = (val: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(val);

const WIZARD_STEPS = ["item", "need", "cash", "now", "finance", "result"] as const;
type Step = typeof WIZARD_STEPS[number];

const AquisicoesRacionais = () => {
  const { t } = useLanguage();
  const [history, setHistory] = useState<PurchaseDecision[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<Step>("item");

  // Form
  const [itemName, setItemName] = useState("");
  const [priceBrl, setPriceBrl] = useState(0);
  const [needLevel, setNeedLevel] = useState<NeedLevel>("gostaria");
  const [canPayCash, setCanPayCash] = useState(false);
  const [needNow, setNeedNow] = useState(false);
  const [taxRate, setTaxRate] = useState(0.30);
  const [interestRate, setInterestRate] = useState(2);
  const [months, setMonths] = useState(12);
  const [cashDiscount, setCashDiscount] = useState(10);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggested, setAiSuggested] = useState(false);
  const [aiNotes, setAiNotes] = useState("");
  const [aiImageUrl, setAiImageUrl] = useState("");
  const [aiSource, setAiSource] = useState("");
  const [aiSourceUrl, setAiSourceUrl] = useState("");
  const [showTaxDetails, setShowTaxDetails] = useState(false);

  const fetchAiEstimate = async () => {
    if (!itemName.trim()) return;
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("estimate-price", {
        body: { item_name: itemName.trim() },
      });
      if (error) throw error;
      if (data?.data) {
        const est = data.data;
        if (est.estimated_price_brl && est.estimated_price_brl > 0) {
          setPriceBrl(Math.round(est.estimated_price_brl));
        }
        if (est.average_interest_rate_monthly) {
          setInterestRate(Number((est.average_interest_rate_monthly * 100).toFixed(1)));
        }
        if (est.average_tax_rate) {
          setTaxRate(est.average_tax_rate);
        }
        if (est.average_cash_discount) {
          setCashDiscount(Number((est.average_cash_discount * 100).toFixed(0)));
        }
        if (est.typical_installments) {
          setMonths(est.typical_installments);
        }
        setAiNotes(est.notes || "");
        setAiImageUrl(est.image_url || "");
        setAiSource(est.source || "");
        setAiSourceUrl(est.source_url || "");
        setAiSuggested(true);
        toast.success(t("acq.aiApplied"), {
          description: est.notes || undefined,
        });
      }
    } catch (e: any) {
      toast.error(t("acq.aiError") + ": " + (e.message || ""));
    } finally {
      setAiLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data } = await supabase
        .from("purchase_decisions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      setHistory((data || []) as PurchaseDecision[]);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHistory(); }, []);

  const evaluation = useMemo(() =>
    evaluatePurchase(priceBrl, needLevel, canPayCash, needNow, taxRate, interestRate / 100, months, cashDiscount / 100),
    [priceBrl, needLevel, canPayCash, needNow, taxRate, interestRate, months, cashDiscount]
  );

  const taxBreakdown = useMemo(() => {
    const totalTaxInPrice = evaluation.tax_estimate_brl;
    const totalPct = taxRate;
    const icmsPct = Math.min(totalPct * 0.55, 0.22);
    const ipiPct = Math.min(totalPct * 0.20, 0.15);
    const pisPct = totalPct * 0.05;
    const cofinsPct = totalPct * 0.20;

    return {
      icms: { pct: icmsPct, value: totalTaxInPrice * (icmsPct / totalPct), label: 'ICMS' },
      ipi: { pct: ipiPct, value: totalTaxInPrice * (ipiPct / totalPct), label: 'IPI' },
      pis: { pct: pisPct, value: totalTaxInPrice * (pisPct / totalPct), label: 'PIS' },
      cofins: { pct: cofinsPct, value: totalTaxInPrice * (cofinsPct / totalPct), label: 'COFINS' },
    };
  }, [evaluation, taxRate]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error(t("acq.loginRequired")); return; }
      const { error } = await supabase.from("purchase_decisions").insert({
        user_id: user.id,
        item_name: itemName.trim().slice(0, 200),
        price_brl: priceBrl,
        need_level: needLevel,
        can_pay_cash: canPayCash,
        need_now: needNow,
        tax_estimate_brl: evaluation.tax_estimate_brl,
        total_interest_brl: evaluation.total_interest_brl,
        total_cost_financing_brl: evaluation.total_cost_financing_brl,
        total_cost_cash_discount_brl: evaluation.total_cost_cash_discount_brl,
        recommendation: evaluation.recommendation,
      });
      if (error) throw error;
      toast.success(t("acq.saved"));
      resetForm();
      await fetchHistory();
    } catch (err: any) {
      toast.error(t("acq.errorSaving") + ": " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("purchase_decisions").delete().eq("id", id);
    if (error) toast.error(t("acq.errorRemoving"));
    else { toast.success(t("acq.removed")); await fetchHistory(); }
  };

  const resetForm = () => {
    setStep("item");
    setItemName("");
    setPriceBrl(0);
    setNeedLevel("gostaria");
    setCanPayCash(false);
    setNeedNow(false);
    setAiSuggested(false);
    setAiNotes("");
  };

  const next = () => {
    const i = WIZARD_STEPS.indexOf(step);
    if (i < WIZARD_STEPS.length - 1) setStep(WIZARD_STEPS[i + 1]);
  };
  const prev = () => {
    const i = WIZARD_STEPS.indexOf(step);
    if (i > 0) setStep(WIZARD_STEPS[i - 1]);
  };

  return (
    <ModulePageLayout title={t("acq.title")} subtitle={t("acq.subtitle")} icon={ShoppingCart} colorClass="module-acquisition">
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <Tabs defaultValue="new" className="w-full">
          <TabsList className="w-full grid grid-cols-2">
            <TabsTrigger value="new"><Plus className="w-4 h-4 mr-1" /> {t("acq.newDecision")}</TabsTrigger>
            <TabsTrigger value="history"><History className="w-4 h-4 mr-1" /> {t("acq.history")}</TabsTrigger>
          </TabsList>

          <TabsContent value="new" className="mt-4">
            <div className="w-full max-w-lg mx-auto">
              <div className="flex items-center justify-center gap-2 mb-6">
                {WIZARD_STEPS.map((s, i) => (
                  <div
                    key={s}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      WIZARD_STEPS.indexOf(step) >= i ? "bg-primary" : "bg-border"
                    }`}
                  />
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  {step === "item" && (
                    <>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-semibold text-foreground">{t("acq.whatBuy")}</h3>
                        <InfoTooltip tooltip={t("acq.whatBuyTooltip")} details={t("acq.whatBuyDetails")} />
                      </div>
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">{t("acq.item")}</Label>
                          <Input
                            value={itemName}
                            onChange={(e) => setItemName(e.target.value)}
                            placeholder={t("acq.itemPlaceholder")}
                            maxLength={200}
                            className="bg-secondary border-border"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">
                            {t("acq.priceBrl")} {aiSuggested && <span className="text-primary text-[10px]">{t("acq.aiSuggested")}</span>}
                          </Label>
                          <Input
                            type="number"
                            value={priceBrl || ""}
                            onChange={(e) => { setPriceBrl(Number(e.target.value)); setAiSuggested(false); }}
                            placeholder="R$ 0"
                            className="bg-secondary border-border"
                          />
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={fetchAiEstimate}
                          disabled={aiLoading || !itemName.trim()}
                          className="gap-1"
                        >
                          {aiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                          {aiLoading ? t("acq.estimating") : t("acq.estimateAi")}
                        </Button>
                        {aiNotes && (
                          <p className="text-[10px] text-muted-foreground bg-secondary/50 rounded p-2">
                            💡 IA: {aiNotes}
                          </p>
                        )}
                        {aiImageUrl && (
                          <div className="rounded-lg overflow-hidden border border-border">
                            <img src={aiImageUrl} alt={itemName} className="w-full h-40 object-contain bg-white" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                          </div>
                        )}
                        {aiSource && (
                          <p className="text-[10px] text-muted-foreground">
                            {t("acq.source")}: <a href={aiSourceUrl || "#"} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{aiSource}</a>
                          </p>
                        )}
                      </div>
                    </>
                  )}

                  {step === "need" && (
                    <>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-semibold text-foreground">{t("acq.needLevel")}</h3>
                        <InfoTooltip tooltip={t("acq.needLevelTooltip")} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {NEED_LEVELS.map((n) => (
                          <button
                            key={n.value}
                            onClick={() => setNeedLevel(n.value)}
                            className={`p-4 rounded-xl border text-left transition-all ${
                              needLevel === n.value
                                ? "border-primary bg-primary/10"
                                : "border-border bg-card hover:border-muted-foreground"
                            }`}
                          >
                            <span className="text-2xl">{n.emoji}</span>
                            <p className={`text-sm font-semibold mt-1 ${needLevel === n.value ? "text-primary" : "text-foreground"}`}>
                              {t(n.labelKey)}
                            </p>
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  {step === "cash" && (
                    <>
                      <h3 className="text-xl font-semibold text-foreground">{t("acq.canPayCash")}</h3>
                      <p className="text-sm text-muted-foreground">{t("acq.canPayCashDesc")}</p>
                      <div className="flex gap-3">
                        {[true, false].map((v) => (
                          <button
                            key={String(v)}
                            onClick={() => setCanPayCash(v)}
                            className={`flex-1 p-5 rounded-xl border text-center transition-all ${
                              canPayCash === v
                                ? "border-primary bg-primary/10"
                                : "border-border bg-card hover:border-muted-foreground"
                            }`}
                          >
                            <span className="text-3xl">{v ? "✅" : "❌"}</span>
                            <p className={`text-sm font-semibold mt-2 ${canPayCash === v ? "text-primary" : "text-foreground"}`}>
                              {v ? t("acq.yes") : t("acq.no")}
                            </p>
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  {step === "now" && (
                    <>
                      <h3 className="text-xl font-semibold text-foreground">{t("acq.needNow")}</h3>
                      <p className="text-sm text-muted-foreground">{t("acq.needNowDesc")}</p>
                      <div className="flex gap-3">
                        {[true, false].map((v) => (
                          <button
                            key={String(v)}
                            onClick={() => setNeedNow(v)}
                            className={`flex-1 p-5 rounded-xl border text-center transition-all ${
                              needNow === v
                                ? "border-primary bg-primary/10"
                                : "border-border bg-card hover:border-muted-foreground"
                            }`}
                          >
                            <span className="text-3xl">{v ? "⚡" : "🐢"}</span>
                            <p className={`text-sm font-semibold mt-2 ${needNow === v ? "text-primary" : "text-foreground"}`}>
                              {v ? t("acq.yesUrgent") : t("acq.canWait")}
                            </p>
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  {step === "finance" && (
                    <>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-semibold text-foreground">{t("acq.financialParams")}</h3>
                        <InfoTooltip tooltip={t("acq.financialParamsTooltip")} details={t("acq.financialParamsDetails")} />
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">
                        {aiSuggested ? t("acq.aiValuesNote") : t("acq.adjustValues")}
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">{t("acq.embeddedTax")}</Label>
                          <Input
                            type="number"
                            value={(taxRate * 100).toFixed(0)}
                            onChange={(e) => setTaxRate(Number(e.target.value) / 100)}
                            className="bg-secondary border-border"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">{t("acq.monthlyInterest")}</Label>
                          <Input
                            type="number"
                            step="0.1"
                            value={interestRate}
                            onChange={(e) => setInterestRate(Number(e.target.value))}
                            className="bg-secondary border-border"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">{t("acq.installments")}</Label>
                          <Input
                            type="number"
                            value={months}
                            onChange={(e) => setMonths(Number(e.target.value))}
                            className="bg-secondary border-border"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">{t("acq.cashDiscountPct")}</Label>
                          <Input
                            type="number"
                            value={cashDiscount}
                            onChange={(e) => setCashDiscount(Number(e.target.value))}
                            className="bg-secondary border-border"
                          />
                        </div>
                      </div>
                      <p className="text-[10px] text-muted-foreground italic">
                        ⓘ {t("acq.taxNote")}
                      </p>
                    </>
                  )}

                  {step === "result" && (
                    <>
                      {/* Recommendation card */}
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-card border-2 border-primary/30 rounded-2xl p-5 text-center"
                      >
                        <span className="text-4xl">{evaluation.recommendation_emoji}</span>
                        <h3 className={`text-lg font-bold mt-2 capitalize ${evaluation.recommendation_color}`}>
                          {evaluation.recommendation}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {itemName || "Item"} • {fmt(priceBrl)}
                        </p>
                      </motion.div>

                      {/* Breakdown */}
                      <div className="bg-card border border-border rounded-xl p-4 space-y-2">
                        <ResultRow label={t("acq.basePrice")} value={fmt(priceBrl)} />
                        
                        <div className="flex items-center justify-between">
                          <button onClick={() => setShowTaxDetails(!showTaxDetails)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors">
                            {t("acq.embeddedTaxes")} (~{(taxRate * 100).toFixed(0)}%)
                            <Info className="w-3 h-3" />
                          </button>
                          <span className="text-sm text-foreground font-medium">{fmt(evaluation.tax_estimate_brl)}</span>
                        </div>
                        
                        {showTaxDetails && (
                          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-secondary/50 rounded-lg p-3 space-y-1.5 text-xs">
                            <p className="font-semibold text-foreground mb-1">{t("acq.taxComposition")}</p>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">ICMS (~{(taxBreakdown.icms.pct * 100).toFixed(0)}%)</span>
                              <span className="text-foreground">{fmt(taxBreakdown.icms.value)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">IPI (~{(taxBreakdown.ipi.pct * 100).toFixed(0)}%)</span>
                              <span className="text-foreground">{fmt(taxBreakdown.ipi.value)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">PIS (~{(taxBreakdown.pis.pct * 100).toFixed(1)}%)</span>
                              <span className="text-foreground">{fmt(taxBreakdown.pis.value)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">COFINS (~{(taxBreakdown.cofins.pct * 100).toFixed(0)}%)</span>
                              <span className="text-foreground">{fmt(taxBreakdown.cofins.value)}</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground italic mt-1">
                              ⓘ {t("acq.taxAlreadyIncluded")}
                            </p>
                          </motion.div>
                        )}
                        
                        <p className="text-[10px] text-muted-foreground italic">
                          ⓘ {t("acq.priceIncludesTax")}
                        </p>
                        
                        <div className="border-t border-border pt-2 mt-2">
                          <p className="text-xs font-semibold text-muted-foreground mb-2">{t("acq.ifFinance")} ({months}x {t("acq.withInterest")} {interestRate}%{t("acq.perMonth")})</p>
                          <ResultRow label={t("acq.monthlyPayment")} value={fmt(evaluation.monthly_payment)} />
                          <ResultRow label={t("acq.totalInterest")} value={fmt(evaluation.total_interest_brl)} negative />
                          <ResultRow label={t("acq.totalFinanced")} value={fmt(evaluation.total_cost_financing_brl)} bold />
                        </div>
                        <div className="border-t border-border pt-2 mt-2">
                          <p className="text-xs font-semibold text-muted-foreground mb-2">{t("acq.ifCash")} ({cashDiscount}% {t("acq.cashDiscount")})</p>
                          <ResultRow label={t("acq.totalCash")} value={fmt(evaluation.total_cost_cash_discount_brl)} bold accent />
                        </div>
                        <div className="border-t border-border pt-2 mt-2">
                          <ResultRow
                            label={t("acq.savings")}
                            value={fmt(evaluation.total_cost_financing_brl - evaluation.total_cost_cash_discount_brl)}
                            bold
                            accent
                          />
                        </div>
                      </div>

                      {/* Explanation */}
                      <div className="bg-secondary/50 border border-border rounded-xl p-4">
                        <p className="text-xs font-semibold text-foreground mb-2">{t("acq.howCalculated")}</p>
                        <div className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                          <p>• <strong>{t("acq.embeddedTaxes")} (~{(taxRate * 100).toFixed(0)}%)</strong>: ICMS, IPI, PIS, COFINS. {fmt(evaluation.tax_estimate_brl)} / {fmt(priceBrl)}.</p>
                          <p>• <strong>{t("acq.monthlyInterest")} ({interestRate}%)</strong>: {months}x → {fmt(evaluation.total_interest_brl)} → {fmt(evaluation.total_cost_financing_brl)}.</p>
                          <p>• <strong>{t("acq.cashDiscountPct")} ({cashDiscount}%)</strong>: {fmt(evaluation.total_cost_cash_discount_brl)}.</p>
                          <p>• <strong>{t("acq.savings")}</strong>: {fmt(evaluation.total_cost_financing_brl - evaluation.total_cost_cash_discount_brl)}.</p>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <Button variant="outline" onClick={resetForm} className="flex-1">
                          {t("acq.newAnalysis")}
                        </Button>
                        <Button onClick={handleSave} disabled={saving || !itemName.trim()} className="flex-1">
                          {saving ? t("acq.saving") : t("acq.saveDecision")}
                        </Button>
                      </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Nav buttons */}
              {step !== "result" && (
                <div className="flex justify-between mt-6">
                  <Button variant="outline" onClick={prev} disabled={step === "item"}>
                    {t("acq.back")}
                  </Button>
                  <Button
                    onClick={next}
                    disabled={step === "item" && (!itemName.trim() || priceBrl <= 0)}
                  >
                    {t("acq.next")}
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="mt-4 space-y-3">
            {history.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-12">
                {t("acq.noHistory")}
              </p>
            ) : (
              history.map((d) => (
                <motion.div
                  key={d.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-card border border-border rounded-xl p-4"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{d.item_name}</p>
                      <p className="text-xs text-muted-foreground">{fmt(Number(d.price_brl))} • {new Date(d.created_at).toLocaleDateString("pt-BR")}</p>
                    </div>
                    <button onClick={() => handleDelete(d.id)} className="text-muted-foreground hover:text-destructive transition-colors p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`text-xs font-semibold capitalize px-2 py-0.5 rounded-full ${
                      d.recommendation?.includes("não") ? "bg-destructive/10 text-destructive"
                        : d.recommendation?.includes("vista") ? "bg-primary/10 text-primary"
                        : "bg-secondary text-muted-foreground"
                    }`}>
                      {d.recommendation}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {t("acq.financed")}: {fmt(Number(d.total_cost_financing_brl))} | {t("acq.cash")}: {fmt(Number(d.total_cost_cash_discount_brl))}
                    </span>
                  </div>
                </motion.div>
              ))
            )}
          </TabsContent>
        </Tabs>
      )}

      <RytenbandLessons
        collapsedByDefault
        defaultCategories={["investimentos", "psicologia", "vida"]}
        title="Princípios de Rytenband para decidir comprar"
        subtitle="Lições aplicadas a cada nova aquisição: dívida, manada e ganância."
        highlight={[
          { id: 29, reason: "Toda compra parcelada vira dívida — e dívida é sempre escravidão. Prefira pagar à vista." },
          { id: 11, reason: "Controle a energia do dinheiro: distinga necessidade real do desejo de impulso." },
          { id: 13, reason: "A manada compra no hype — questione se o item é mesmo seu, não da multidão." },
          { id: 1, reason: "Humildade diante da incerteza: não assuma que a renda futura cobre o parcelamento." },
        ]}
      />
    </ModulePageLayout>
  );
};

const ResultRow = ({ label, value, negative, bold, accent }: {
  label: string; value: string; negative?: boolean; bold?: boolean; accent?: boolean;
}) => (
  <div className="flex justify-between text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className={`font-medium ${
      accent ? "text-primary" : negative ? "text-destructive" : bold ? "text-foreground font-semibold" : "text-foreground"
    }`}>
      {negative ? `+ ${value}` : value}
    </span>
  </div>
);

export default AquisicoesRacionais;
