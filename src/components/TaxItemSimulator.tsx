import { useState, useMemo } from "react";
import { Plus, Trash2, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ITEM_CATEGORIES, calculateItemTaxes, type SimulationItem } from "@/lib/tax-catalog";
import { motion } from "framer-motion";

const fmt = (val: number, currency: "BRL" | "USD" = "BRL") =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency, maximumFractionDigits: 0 }).format(val);

export default function TaxItemSimulator() {
  const [items, setItems] = useState<SimulationItem[]>([]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("produto");
  const [priceBrl, setPriceBrl] = useState<number>(0);
  const [priceUsd, setPriceUsd] = useState<number>(0);

  const addItem = () => {
    if (!name || priceBrl <= 0) return;
    setItems(prev => [...prev, {
      id: crypto.randomUUID(),
      name,
      category,
      priceBrl,
      priceUsd: priceUsd || priceBrl / 5.5,
    }]);
    setName("");
    setPriceBrl(0);
    setPriceUsd(0);
  };

  const removeItem = (id: string) => setItems(prev => prev.filter(i => i.id !== id));

  const results = useMemo(() => items.map(item => ({
    item,
    ...calculateItemTaxes(item),
  })), [items]);

  const totals = useMemo(() => {
    const brPrice = results.reduce((s, r) => s + r.item.priceBrl, 0);
    const usPrice = results.reduce((s, r) => s + r.item.priceUsd, 0);
    const brTax = results.reduce((s, r) => s + r.brTotal, 0);
    const usTax = results.reduce((s, r) => s + r.usTotal, 0);
    return {
      brPrice, usPrice, brTax, usTax,
      brTotal: brPrice + brTax,
      usTotal: usPrice + usTax,
      brPct: brPrice > 0 ? (brTax / brPrice) * 100 : 0,
      usPct: usPrice > 0 ? (usTax / usPrice) * 100 : 0,
    };
  }, [results]);

  return (
    <div className="space-y-4">
      {/* Add item form */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-primary" />
          Simulador Item a Item — BR × EUA
        </h3>
        <p className="text-xs text-muted-foreground">
          Adicione bens ou serviços para comparar a carga tributária entre Brasil e EUA.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[10px] text-muted-foreground">Nome do item</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: iPhone 16" className="bg-secondary border-border" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] text-muted-foreground">Categoria</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="bg-secondary border-border"><SelectValue /></SelectTrigger>
              <SelectContent>
                {ITEM_CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] text-muted-foreground">Preço Brasil (R$)</Label>
            <Input type="number" value={priceBrl || ""} onChange={e => setPriceBrl(Number(e.target.value))} placeholder="0" className="bg-secondary border-border" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] text-muted-foreground">Preço EUA (US$) — opcional</Label>
            <Input type="number" value={priceUsd || ""} onChange={e => setPriceUsd(Number(e.target.value))} placeholder="Auto: R$/5.5" className="bg-secondary border-border" />
          </div>
        </div>
        <Button onClick={addItem} disabled={!name || priceBrl <= 0} size="sm" className="w-full gap-2">
          <Plus className="w-3 h-3" /> Adicionar item
        </Button>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <>
          {results.map(({ item, brTotal, usTotal, brDetails, usDetails }) => (
            <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">{item.name}</p>
                  <p className="text-[10px] text-muted-foreground">{ITEM_CATEGORIES.find(c => c.value === item.category)?.label}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => removeItem(item.id)}><Trash2 className="w-3 h-3 text-destructive" /></Button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* BR */}
                <div className="rounded-lg p-3 bg-secondary/50 space-y-1">
                  <p className="text-[10px] font-semibold text-foreground">🇧🇷 Brasil</p>
                  <p className="text-xs text-muted-foreground">Preço: {fmt(item.priceBrl)}</p>
                  {brDetails.map(d => (
                    <p key={d.tax} className="text-[10px] text-muted-foreground">
                      {d.tax}: {(d.rate * 100).toFixed(1)}% = {fmt(d.amount)}
                    </p>
                  ))}
                  <p className="text-xs font-semibold text-destructive border-t border-border pt-1">
                    Impostos: {fmt(brTotal)} ({item.priceBrl > 0 ? ((brTotal / item.priceBrl) * 100).toFixed(1) : 0}%)
                  </p>
                  <p className="text-xs font-bold text-foreground">
                    Custo total: {fmt(item.priceBrl + brTotal)}
                  </p>
                </div>

                {/* US */}
                <div className="rounded-lg p-3 bg-secondary/50 space-y-1">
                  <p className="text-[10px] font-semibold text-foreground">🇺🇸 EUA</p>
                  <p className="text-xs text-muted-foreground">Preço: {fmt(item.priceUsd, "USD")}</p>
                  {usDetails.map(d => (
                    <p key={d.tax} className="text-[10px] text-muted-foreground">
                      {d.tax}: {(d.rate * 100).toFixed(1)}% = {fmt(d.amount, "USD")}
                    </p>
                  ))}
                  <p className="text-xs font-semibold text-destructive border-t border-border pt-1">
                    Impostos: {fmt(usTotal, "USD")} ({item.priceUsd > 0 ? ((usTotal / item.priceUsd) * 100).toFixed(1) : 0}%)
                  </p>
                  <p className="text-xs font-bold text-foreground">
                    Custo total: {fmt(item.priceUsd + usTotal, "USD")}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}

          {/* Grand totals */}
          <div className="bg-primary/5 border-2 border-primary/30 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-foreground">📊 Resumo Total — {results.length} {results.length === 1 ? "item" : "itens"}</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-foreground">🇧🇷 Brasil</p>
                <p className="text-xs text-muted-foreground">Preços: {fmt(totals.brPrice)}</p>
                <p className="text-xs text-destructive font-semibold">Impostos: {fmt(totals.brTax)} ({totals.brPct.toFixed(1)}%)</p>
                <p className="text-sm font-bold text-foreground">Total: {fmt(totals.brTotal)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-foreground">🇺🇸 EUA</p>
                <p className="text-xs text-muted-foreground">Preços: {fmt(totals.usPrice, "USD")}</p>
                <p className="text-xs text-destructive font-semibold">Impostos: {fmt(totals.usTax, "USD")} ({totals.usPct.toFixed(1)}%)</p>
                <p className="text-sm font-bold text-foreground">Total: {fmt(totals.usTotal, "USD")}</p>
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground">
              Diferença de carga: {(totals.brPct - totals.usPct).toFixed(1)}pp {totals.brPct > totals.usPct ? "(Brasil mais caro)" : "(EUA mais caro)"}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
