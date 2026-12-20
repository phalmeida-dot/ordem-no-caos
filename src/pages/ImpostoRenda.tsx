/**
 * Imposto de Renda — Cofre + Simulador + Assistente IA
 */
import { useState, useMemo, useEffect } from "react";
import { Receipt, Upload, FileText, Trash2, Calculator, MessageSquare, Send, Loader2, Users, Plus, ShieldCheck, Save } from "lucide-react";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const fmt = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

// Tabela progressiva 2025 (anual)
const BRACKETS = [
  { up: 27084, rate: 0, deduct: 0 },
  { up: 33919.80, rate: 0.075, deduct: 2031.30 },
  { up: 45012.60, rate: 0.15, deduct: 4576.79 },
  { up: 55976.16, rate: 0.225, deduct: 7951.74 },
  { up: Infinity, rate: 0.275, deduct: 10751.05 },
];
const DEPENDENT_DEDUCTION = 2275.08;
const EDUCATION_LIMIT = 3561.50;

function computeIRPF({ income, dependents, education, health, inss, otherDeduct, simplified }: {
  income: number; dependents: number; education: number; health: number; inss: number; otherDeduct: number; simplified: boolean;
}) {
  const educDeduct = Math.min(education, EDUCATION_LIMIT * (1 + dependents));
  const depDeduct = dependents * DEPENDENT_DEDUCTION;
  const completeBase = Math.max(0, income - inss - depDeduct - educDeduct - health - otherDeduct);
  const simplifiedDeduct = Math.min(income * 0.2, 16754.34);
  const simplifiedBase = Math.max(0, income - simplifiedDeduct);
  const base = simplified ? simplifiedBase : completeBase;
  const bracket = BRACKETS.find((b) => base <= b.up)!;
  const tax = Math.max(0, base * bracket.rate - bracket.deduct);
  const effective = income > 0 ? (tax / income) * 100 : 0;
  return { base, tax, effective, deductions: simplified ? simplifiedDeduct : depDeduct + educDeduct + health + inss + otherDeduct };
}

const DOC_TYPES = [
  { v: "informe_rendimentos", l: "Informe de Rendimentos" },
  { v: "comprovante_despesa_medica", l: "Despesa Médica" },
  { v: "comprovante_educacao", l: "Educação" },
  { v: "recibo_aluguel", l: "Recibo de Aluguel" },
  { v: "doacao", l: "Doação" },
  { v: "previdencia_privada", l: "Previdência Privada" },
  { v: "outros", l: "Outros" },
];

export default function ImpostoRenda() {
  const { user } = useAuth();
  const [tab, setTab] = useState("simulador");

  // Simulador
  const [sim, setSim] = useState({
    income: "120000",
    dependents: "0",
    education: "0",
    health: "0",
    inss: "0",
    other: "0",
  });
  const completeR = useMemo(
    () =>
      computeIRPF({
        income: parseFloat(sim.income || "0"),
        dependents: parseInt(sim.dependents || "0"),
        education: parseFloat(sim.education || "0"),
        health: parseFloat(sim.health || "0"),
        inss: parseFloat(sim.inss || "0"),
        otherDeduct: parseFloat(sim.other || "0"),
        simplified: false,
      }),
    [sim],
  );
  const simpleR = useMemo(
    () =>
      computeIRPF({
        income: parseFloat(sim.income || "0"),
        dependents: parseInt(sim.dependents || "0"),
        education: parseFloat(sim.education || "0"),
        health: parseFloat(sim.health || "0"),
        inss: parseFloat(sim.inss || "0"),
        otherDeduct: parseFloat(sim.other || "0"),
        simplified: true,
      }),
    [sim],
  );
  const better = completeR.tax <= simpleR.tax ? "complete" : "simplified";

  // Cofre
  const [docs, setDocs] = useState<any[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [docForm, setDocForm] = useState({ doc_type: "informe_rendimentos", description: "", amount: "", reference_year: String(new Date().getFullYear() - 1), file: null as File | null });

  const loadDocs = async () => {
    if (!user) return;
    setLoadingDocs(true);
    const { data } = await supabase.from("ir_documents").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setDocs(data || []);
    setLoadingDocs(false);
  };
  useEffect(() => {
    loadDocs();
  }, [user?.id]);

  const uploadDoc = async () => {
    if (!user || !docForm.file) return toast.error("Selecione um arquivo");
    try {
      const path = `${user.id}/${Date.now()}_${docForm.file.name}`;
      const { error: upErr } = await supabase.storage.from("ir-documents").upload(path, docForm.file);
      if (upErr) throw upErr;
      const { error } = await supabase.from("ir_documents").insert({
        user_id: user.id,
        doc_type: docForm.doc_type,
        description: docForm.description || docForm.file.name,
        amount_brl: docForm.amount ? parseFloat(docForm.amount) : null,
        reference_year: parseInt(docForm.reference_year),
        file_path: path,
        file_name: docForm.file.name,
        file_size: docForm.file.size,
      } as any);
      if (error) throw error;
      toast.success("Documento salvo no cofre");
      setUploadOpen(false);
      setDocForm({ doc_type: "informe_rendimentos", description: "", amount: "", reference_year: String(new Date().getFullYear() - 1), file: null });
      loadDocs();
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    }
  };

  const removeDoc = async (d: any) => {
    if (!confirm("Excluir documento?")) return;
    await supabase.storage.from("ir-documents").remove([d.file_path]);
    await supabase.from("ir_documents").delete().eq("id", d.id);
    toast.success("Excluído");
    loadDocs();
  };

  const downloadDoc = async (d: any) => {
    const { data } = await supabase.storage.from("ir-documents").createSignedUrl(d.file_path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  // Dependentes
  const [deps, setDeps] = useState<any[]>([]);
  const [depForm, setDepForm] = useState({ name: "", relationship: "filho", birth_date: "", cpf: "" });
  const [depOpen, setDepOpen] = useState(false);
  const loadDeps = async () => {
    if (!user) return;
    const { data } = await supabase.from("ir_dependents").select("*").eq("user_id", user.id).order("name");
    setDeps(data || []);
  };
  useEffect(() => {
    loadDeps();
  }, [user?.id]);
  const saveDep = async () => {
    if (!user || !depForm.name) return;
    const { error } = await supabase.from("ir_dependents").insert({
      user_id: user.id,
      base_year: new Date().getFullYear() - 1,
      name: depForm.name,
      relationship: depForm.relationship,
      birth_date: depForm.birth_date || null,
      cpf: depForm.cpf || null,
    } as any);
    if (error) return toast.error("Erro: " + error.message);
    toast.success("Dependente cadastrado");
    setDepOpen(false);
    setDepForm({ name: "", relationship: "filho", birth_date: "", cpf: "" });
    loadDeps();
  };
  const removeDep = async (id: string) => {
    if (!confirm("Excluir dependente?")) return;
    await supabase.from("ir_dependents").delete().eq("id", id);
    loadDeps();
  };

  // Salvar simulação
  const saveSim = async () => {
    if (!user) return;
    const result = better === "complete" ? completeR : simpleR;
    const { error } = await supabase.from("ir_simulations").insert({
      user_id: user.id,
      reference_year: new Date().getFullYear() - 1,
      annual_income_brl: parseFloat(sim.income || "0"),
      total_deductions_brl: result.deductions,
      tax_due_brl: result.tax,
      regime: better,
      data: sim as any,
    } as any);
    if (error) return toast.error("Erro: " + error.message);
    toast.success("Simulação salva");
  };

  // Assistente IA
  const [chat, setChat] = useState<{ role: "user" | "assistant"; content: string }[]>([
    { role: "assistant", content: "Olá! Sou seu assistente de Imposto de Renda. Posso ajudar com regras 2025/2026, dependentes, deduções, regime escolhido, prazos e mais. O que deseja saber?" },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const sendChat = async () => {
    if (!input.trim() || thinking) return;
    const userMsg = input.trim();
    setChat((c) => [...c, { role: "user", content: userMsg }]);
    setInput("");
    setThinking(true);
    try {
      const { data, error } = await supabase.functions.invoke("ir-assistant", {
        body: {
          message: userMsg,
          context: { simulacao: { renda: sim.income, dependentes: sim.dependents, melhor_regime: better } },
        },
      });
      if (error) throw error;
      if (data?.error === "rate_limit") throw new Error("Muitas requisições. Aguarde alguns segundos.");
      if (data?.error === "credits_exhausted") throw new Error("Créditos de IA esgotados. Adicione créditos no workspace.");
      setChat((c) => [...c, { role: "assistant", content: data.reply }]);
    } catch (e: any) {
      setChat((c) => [...c, { role: "assistant", content: `⚠️ ${e.message}` }]);
    } finally {
      setThinking(false);
    }
  };

  return (
    <ModulePageLayout title="Imposto de Renda" subtitle="Cofre, simulador e assistente IA" icon={Receipt} colorClass="module-tax">
      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="simulador">Simulador</TabsTrigger>
          <TabsTrigger value="cofre">Cofre</TabsTrigger>
          <TabsTrigger value="dependentes">Dependentes</TabsTrigger>
          <TabsTrigger value="assistente">Assistente IA</TabsTrigger>
        </TabsList>

        {/* SIMULADOR */}
        <TabsContent value="simulador" className="space-y-4">
          <Card>
            <CardContent className="p-4 space-y-3">
              <p className="text-sm font-semibold flex items-center gap-2">
                <Calculator className="w-4 h-4" /> Dados anuais (ano-calendário {new Date().getFullYear() - 1})
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Renda tributável anual</Label>
                  <Input type="number" value={sim.income} onChange={(e) => setSim({ ...sim, income: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">INSS pago</Label>
                  <Input type="number" value={sim.inss} onChange={(e) => setSim({ ...sim, inss: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Nº de dependentes</Label>
                  <Input type="number" value={sim.dependents} onChange={(e) => setSim({ ...sim, dependents: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Despesas educação</Label>
                  <Input type="number" value={sim.education} onChange={(e) => setSim({ ...sim, education: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Despesas saúde (sem limite)</Label>
                  <Input type="number" value={sim.health} onChange={(e) => setSim({ ...sim, health: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Outras deduções (prev. priv. etc)</Label>
                  <Input type="number" value={sim.other} onChange={(e) => setSim({ ...sim, other: e.target.value })} />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-3">
            <Card className={better === "complete" ? "border-emerald-500/40 bg-emerald-500/5" : ""}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">Declaração Completa</p>
                  {better === "complete" && <Badge className="bg-emerald-500">Mais vantajosa</Badge>}
                </div>
                <p className="text-2xl font-extrabold">{fmt(completeR.tax)}</p>
                <p className="text-xs text-muted-foreground">
                  Base: {fmt(completeR.base)} · Alíquota efetiva: {completeR.effective.toFixed(2)}%
                </p>
                <p className="text-xs text-muted-foreground">Total deduzido: {fmt(completeR.deductions)}</p>
              </CardContent>
            </Card>
            <Card className={better === "simplified" ? "border-emerald-500/40 bg-emerald-500/5" : ""}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">Declaração Simplificada</p>
                  {better === "simplified" && <Badge className="bg-emerald-500">Mais vantajosa</Badge>}
                </div>
                <p className="text-2xl font-extrabold">{fmt(simpleR.tax)}</p>
                <p className="text-xs text-muted-foreground">
                  Base: {fmt(simpleR.base)} · Alíquota efetiva: {simpleR.effective.toFixed(2)}%
                </p>
                <p className="text-xs text-muted-foreground">Desconto padrão: {fmt(simpleR.deductions)}</p>
              </CardContent>
            </Card>
          </div>

          <Button onClick={saveSim} variant="outline" className="gap-2">
            <Save className="w-4 h-4" /> Salvar simulação
          </Button>

          <Card className="bg-amber-500/5 border-amber-500/20">
            <CardContent className="p-3 text-xs text-amber-200/80">
              ⚠️ Simulação informativa. Valores baseados na tabela 2025 da Receita Federal. Sempre consulte um contador para casos complexos.
            </CardContent>
          </Card>
        </TabsContent>

        {/* COFRE */}
        <TabsContent value="cofre" className="space-y-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Documentos privados — armazenamento criptografado
            </div>
            <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1">
                  <Upload className="w-4 h-4" /> Enviar documento
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Novo documento IR</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Tipo</Label>
                    <Select value={docForm.doc_type} onValueChange={(v) => setDocForm({ ...docForm, doc_type: v })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DOC_TYPES.map((d) => (
                          <SelectItem key={d.v} value={d.v}>
                            {d.l}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Ano-base</Label>
                      <Input type="number" value={docForm.reference_year} onChange={(e) => setDocForm({ ...docForm, reference_year: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Valor (R$)</Label>
                      <Input type="number" step="0.01" value={docForm.amount} onChange={(e) => setDocForm({ ...docForm, amount: e.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Descrição</Label>
                    <Input value={docForm.description} onChange={(e) => setDocForm({ ...docForm, description: e.target.value })} placeholder="Ex: Recibo Dr. Silva 03/2025" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Arquivo (PDF, JPG, PNG)</Label>
                    <Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setDocForm({ ...docForm, file: e.target.files?.[0] || null })} />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={uploadDoc}>Enviar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {loadingDocs && <p className="text-sm text-muted-foreground">Carregando...</p>}
          {!loadingDocs && docs.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                Nenhum documento. Envie informes de rendimentos, recibos médicos, comprovantes de educação etc.
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {docs.map((d) => {
              const type = DOC_TYPES.find((t) => t.v === d.doc_type);
              return (
                <Card key={d.id}>
                  <CardContent className="p-3 flex items-center gap-3">
                    <FileText className="w-5 h-5 text-primary shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{d.description || d.file_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {type?.l} · Ano-base {d.reference_year}
                        {d.amount_brl ? ` · ${fmt(Number(d.amount_brl))}` : ""}
                      </p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => downloadDoc(d)}>
                      Abrir
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => removeDoc(d)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* DEPENDENTES */}
        <TabsContent value="dependentes" className="space-y-3">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              <Users className="inline w-4 h-4 mr-1" /> Cada dependente reduz {fmt(DEPENDENT_DEDUCTION)}/ano da base de cálculo
            </p>
            <Dialog open={depOpen} onOpenChange={setDepOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1">
                  <Plus className="w-4 h-4" /> Novo
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Cadastrar dependente</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Nome completo *</Label>
                    <Input value={depForm.name} onChange={(e) => setDepForm({ ...depForm, name: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Parentesco</Label>
                      <Select value={depForm.relationship} onValueChange={(v) => setDepForm({ ...depForm, relationship: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="filho">Filho(a)</SelectItem>
                          <SelectItem value="conjuge">Cônjuge/Companheiro(a)</SelectItem>
                          <SelectItem value="pai_mae">Pai/Mãe</SelectItem>
                          <SelectItem value="enteado">Enteado(a)</SelectItem>
                          <SelectItem value="irmao">Irmão(ã)</SelectItem>
                          <SelectItem value="outro">Outro</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Nascimento</Label>
                      <Input type="date" value={depForm.birth_date} onChange={(e) => setDepForm({ ...depForm, birth_date: e.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">CPF (opcional)</Label>
                    <Input value={depForm.cpf} onChange={(e) => setDepForm({ ...depForm, cpf: e.target.value })} placeholder="000.000.000-00" />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={saveDep}>Salvar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {deps.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                Nenhum dependente cadastrado.
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {deps.map((d) => (
              <Card key={d.id}>
                <CardContent className="p-3 flex items-center gap-3">
                  <Users className="w-5 h-5 text-primary" />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{d.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {d.relationship} {d.birth_date ? `· nasc. ${new Date(d.birth_date).toLocaleDateString("pt-BR")}` : ""}
                      {d.cpf ? ` · CPF ${d.cpf}` : ""}
                    </p>
                  </div>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => removeDep(d.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* ASSISTENTE IA */}
        <TabsContent value="assistente" className="space-y-3">
          <Card>
            <CardContent className="p-0">
              <div className="border-b border-border p-3 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-primary" />
                <p className="text-sm font-semibold">Assistente IA — Imposto de Renda</p>
              </div>
              <div className="h-[400px] overflow-y-auto p-3 space-y-3">
                {chat.map((m, i) => (
                  <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}>
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    </div>
                  </div>
                ))}
                {thinking && (
                  <div className="flex justify-start">
                    <div className="bg-secondary rounded-lg px-3 py-2 text-sm flex items-center gap-2">
                      <Loader2 className="w-3 h-3 animate-spin" /> Pensando...
                    </div>
                  </div>
                )}
              </div>
              <div className="border-t border-border p-3 flex gap-2">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendChat();
                    }
                  }}
                  placeholder="Ex: Tenho 2 filhos, ganho R$ 8 mil/mês, melhor regime?"
                  rows={2}
                  className="resize-none"
                />
                <Button onClick={sendChat} disabled={thinking || !input.trim()} size="icon" className="h-auto">
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
          <p className="text-xs text-muted-foreground text-center">
            ⚠️ Respostas informativas baseadas na legislação brasileira 2025. Não substituem consultoria contábil.
          </p>
        </TabsContent>
      </Tabs>
    </ModulePageLayout>
  );
}
