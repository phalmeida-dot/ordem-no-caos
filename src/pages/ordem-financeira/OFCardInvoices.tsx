import { useState, useRef } from "react";
import { FileText, Upload, Trash2, Eye, AlertTriangle, CreditCard } from "lucide-react";
import ModulePageLayout from "@/components/ModulePageLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useCardInvoices, useCreateCardInvoice, useDeleteCardInvoice, useInvoiceTransactions, type CardInvoice } from "@/hooks/useCardInvoices";
import { motion } from "framer-motion";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

const MONTHS = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

interface ParsedEntry {
  date?: string;
  description: string;
  amount: number;
  type: "RECEITA" | "DESPESA" | "PARCELADO";
  installment_number?: number;
  total_installments?: number;
  installment_identifier?: string;
}

const OFCardInvoices = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: invoices, isLoading } = useCardInvoices();
  const createInvoice = useCreateCardInvoice();
  const deleteInvoice = useDeleteCardInvoice();
  const fileRef = useRef<HTMLInputElement>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ bank: "", card_brand: "", reference_month: new Date().getMonth() + 1, reference_year: new Date().getFullYear() });

  const [previewEntries, setPreviewEntries] = useState<ParsedEntry[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<CardInvoice | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CardInvoice | null>(null);
  const [viewInvoice, setViewInvoice] = useState<CardInvoice | null>(null);
  const { data: viewTransactions } = useInvoiceTransactions(viewInvoice?.id ?? null);

  // Installment detection state
  const [detectedInstallments, setDetectedInstallments] = useState<{ description: string; amount: number; installment_number: number; total_installments: number; identifier: string }[]>([]);
  const [installmentPromptOpen, setInstallmentPromptOpen] = useState(false);
  const [currentInvoiceId, setCurrentInvoiceId] = useState<string | null>(null);

  // Extract text from PDF using pdf.js
  const extractTextFromPdf = async (file: File): Promise<string> => {
    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    const lines: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item: any) => ("str" in item ? item.str : ""))
        .join(" ");
      lines.push(pageText);
    }
    return lines.join("\n");
  };

  const handleUpload = async () => {
    const files = fileRef.current?.files;
    if (!files?.length) {
      toast({ title: "Selecione um PDF", variant: "destructive" });
      return;
    }
    const file = files[0];
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "Arquivo excede 10 MB", variant: "destructive" });
      return;
    }
    if (!file.type.includes("pdf")) {
      toast({ title: "Apenas arquivos PDF", variant: "destructive" });
      return;
    }

    setUploading(true);
    try {
      const pdfText = await extractTextFromPdf(file);
      
      // Call edge function to parse
      const { data, error } = await supabase.functions.invoke("parse-card-invoice", {
        body: { pdf_text: pdfText, reference_month: form.reference_month, reference_year: form.reference_year },
      });
      if (error) throw error;

      const entries = (data.entries || []) as ParsedEntry[];
      const detectedBank = data.banco || form.bank || "";
      const detectedTotal = data.total || 0;
      const detectedDueDate = data.vencimento || null;

      // Always create invoice (even with 0 entries — metadata is still valuable)
      const invoice = await createInvoice.mutateAsync({
        file_name: file.name,
        bank: form.bank || detectedBank || null,
        card_brand: form.card_brand || null,
        reference_month: form.reference_month,
        reference_year: form.reference_year,
        total_amount: detectedTotal,
        due_date: detectedDueDate,
        status: entries.length > 0 ? "preview" : "empty",
      });

      if (entries.length === 0) {
        toast({
          title: "✅ Fatura salva!",
          description: `Metadados extraídos (${detectedBank || "banco não identificado"}). Nenhum lançamento automático detectado — o PDF pode conter apenas resumo. Você pode adicionar lançamentos manualmente.`,
        });
        setUploadOpen(false);
      } else {
        // Auto-fill bank in form if detected
        if (detectedBank && !form.bank) {
          setForm((f) => ({ ...f, bank: detectedBank }));
        }

        const msg = entries.length <= 5
          ? `${entries.length} lançamentos extraídos! Revise e confirme.`
          : `Processado com sucesso! ${entries.length} lançamentos detectados.`;
        toast({ title: "✅ " + msg });

        setPreviewInvoice(invoice);
        setPreviewEntries(entries);
        setUploadOpen(false);
        setPreviewOpen(true);
      }
    } catch (err: any) {
      toast({ title: "Erro ao processar PDF", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!previewInvoice || !user) return;
    setSaving(true);
    try {
      const invoiceId = previewInvoice.id;
      const detectedInstallments: { description: string; amount: number; installment_number: number; total_installments: number; identifier: string }[] = [];
      
      for (const entry of previewEntries) {
        if (entry.type === "RECEITA" || entry.type === "DESPESA") {
          await supabase.from("transactions").insert({
            user_id: user.id,
            description: entry.description,
            amount: entry.amount,
            type: entry.type === "RECEITA" ? "income" : "expense",
            date: entry.date || `${previewInvoice.reference_year}-${String(previewInvoice.reference_month).padStart(2, "0")}-01`,
            import_source: "CARTAO",
            invoice_id: invoiceId,
            installment_identifier: entry.installment_identifier || null,
          } as any);
        } else if (entry.type === "PARCELADO") {
          // Create transaction for this month's installment
          await supabase.from("transactions").insert({
            user_id: user.id,
            description: `${entry.description} (${entry.installment_number}/${entry.total_installments})`,
            amount: entry.amount,
            type: "expense",
            date: entry.date || `${previewInvoice.reference_year}-${String(previewInvoice.reference_month).padStart(2, "0")}-01`,
            import_source: "CARTAO",
            invoice_id: invoiceId,
            installment_identifier: entry.installment_identifier || null,
          } as any);

          // Collect installment info for prompt
          if (entry.installment_number && entry.total_installments && entry.installment_identifier) {
            detectedInstallments.push({
              description: entry.description,
              amount: entry.amount,
              installment_number: entry.installment_number,
              total_installments: entry.total_installments,
              identifier: entry.installment_identifier,
            });
          }
        }
      }

      // Update invoice status
      await supabase.from("card_invoices").update({ status: "imported" }).eq("id", invoiceId);

      toast({ title: "Fatura importada!", description: `${previewEntries.length} lançamentos criados.` });
      setPreviewOpen(false);
      setPreviewEntries([]);
      setPreviewInvoice(null);

      // If installments detected, show prompt
      if (detectedInstallments.length > 0) {
        setDetectedInstallments(detectedInstallments);
        setInstallmentPromptOpen(true);
        setCurrentInvoiceId(invoiceId);
      }
    } catch (err: any) {
      toast({ title: "Erro ao salvar", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleInstallmentAction = async (action: 'create' | 'skip') => {
    if (action === 'skip' || !user) {
      setInstallmentPromptOpen(false);
      setDetectedInstallments([]);
      return;
    }

    try {
      for (const inst of detectedInstallments) {
        // Check if installment already exists
        const { data: existing } = await supabase
          .from("installments")
          .select("id")
          .eq("user_id", user.id)
          .eq("installment_identifier", inst.identifier)
          .maybeSingle();

        if (existing) {
          // Update existing - no action needed, it's already tracked
          toast({ title: `Parcelamento "${inst.description}" já está sendo acompanhado.` });
        } else {
          // Create new
          await supabase.from("installments").insert({
            user_id: user.id,
            name: inst.description,
            total_amount: inst.amount * inst.total_installments,
            installment_count: inst.total_installments,
            installment_amount: inst.amount,
            start_date: `${previewInvoice?.reference_year || new Date().getFullYear()}-${String(previewInvoice?.reference_month || 1).padStart(2, "0")}-01`,
            payment_method: "credit_card",
            status: "active",
            installment_identifier: inst.identifier,
            invoice_id: currentInvoiceId,
          } as any);
          toast({ title: `✅ Parcelamento "${inst.description}" criado (${inst.total_installments}x)!` });
        }
      }
    } catch (err: any) {
      toast({ title: "Erro ao criar parcelamentos", description: err.message, variant: "destructive" });
    }

    setInstallmentPromptOpen(false);
    setDetectedInstallments([]);
  };

  const handleDelete = (inv: CardInvoice) => setDeleteTarget(inv);

  const confirmDelete = async (cascade: boolean) => {
    if (!deleteTarget) return;
    try {
      await deleteInvoice.mutateAsync({ id: deleteTarget.id, cascade });
      toast({ title: "Fatura excluída", description: cascade ? "Todos os lançamentos vinculados foram removidos." : "Lançamentos mantidos nas planilhas." });
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
    setDeleteTarget(null);
  };

  const grouped = (invoices || []).reduce<Record<string, CardInvoice[]>>((acc, inv) => {
    const key = `${inv.reference_year}-${String(inv.reference_month).padStart(2, "0")}`;
    (acc[key] = acc[key] || []).push(inv);
    return acc;
  }, {});

  return (
    <ModulePageLayout title="Faturas de Cartão" subtitle="Importar & Gerenciar" icon={CreditCard} colorClass="module-finance">
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-muted-foreground">{invoices?.length || 0} faturas importadas</p>
        <Button size="sm" onClick={() => setUploadOpen(true)}>
          <Upload className="w-4 h-4 mr-1" /> Enviar PDF
        </Button>
      </div>

      {isLoading && <p className="text-muted-foreground text-sm">Carregando...</p>}

      {Object.entries(grouped).sort(([a], [b]) => b.localeCompare(a)).map(([key, invs]) => {
        const [y, m] = key.split("-");
        return (
          <motion.div key={key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
            <h3 className="text-sm font-semibold text-muted-foreground mb-2">{MONTHS[parseInt(m) - 1]} {y}</h3>
            <div className="space-y-2">
              {invs.map((inv) => (
                <Card key={inv.id} className="border-border">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-primary" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{inv.file_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {inv.bank && `${inv.bank} · `}{inv.card_brand && `${inv.card_brand} · `}
                          {inv.total_amount ? fmt(inv.total_amount) : "—"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={inv.status === "imported" ? "default" : "secondary"} className="text-[10px]">
                        {inv.status === "imported" ? "Importada" : "Pendente"}
                      </Badge>
                      <Button variant="ghost" size="icon" onClick={() => setViewInvoice(inv)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(inv)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </motion.div>
        );
      })}

      {!isLoading && (!invoices || invoices.length === 0) && (
        <div className="text-center py-12 text-muted-foreground">
          <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Nenhuma fatura importada ainda.</p>
          <p className="text-xs mt-1">Clique em "Enviar PDF" para começar.</p>
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Importar Fatura PDF</DialogTitle>
            <DialogDescription>Selecione o arquivo e informe os dados do cartão.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input ref={fileRef} type="file" accept=".pdf" />
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="Banco (ex: Nubank)" value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} />
              <Input placeholder="Bandeira (ex: Visa)" value={form.card_brand} onChange={(e) => setForm({ ...form, card_brand: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select value={String(form.reference_month)} onValueChange={(v) => setForm({ ...form, reference_month: parseInt(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTHS.map((m, i) => (
                    <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input type="number" value={form.reference_year} onChange={(e) => setForm({ ...form, reference_year: parseInt(e.target.value) })} />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleUpload} disabled={uploading}>
              {uploading ? "Processando…" : "Processar PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={(open) => { if (!open && previewInvoice) { deleteInvoice.mutateAsync({ id: previewInvoice.id, cascade: false }); } setPreviewOpen(open); }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pré-visualização — {previewEntries.length} lançamentos</DialogTitle>
            <DialogDescription>Revise antes de confirmar a importação.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1 text-xs">
            {previewEntries.map((e, i) => (
              <div key={i} className="flex items-center justify-between py-1.5 border-b border-border/50">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Badge variant={e.type === "RECEITA" ? "default" : e.type === "PARCELADO" ? "secondary" : "outline"} className="text-[9px] shrink-0">
                    {e.type === "RECEITA" ? "REC" : e.type === "PARCELADO" ? "PARC" : "DESP"}
                  </Badge>
                  <span className="truncate text-foreground">{e.description}</span>
                </div>
                <span className={`font-mono shrink-0 ml-2 ${e.type === "RECEITA" ? "text-green-400" : "text-foreground"}`}>
                  {e.type === "RECEITA" ? "+" : "-"}{fmt(e.amount)}
                </span>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { if (previewInvoice) deleteInvoice.mutateAsync({ id: previewInvoice.id, cascade: false }); setPreviewOpen(false); }}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmImport} disabled={saving}>
              {saving ? "Salvando…" : "Confirmar Importação"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Invoice Transactions */}
      <Dialog open={!!viewInvoice} onOpenChange={(open) => !open && setViewInvoice(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewInvoice?.file_name}</DialogTitle>
            <DialogDescription>
              {viewInvoice?.bank && `${viewInvoice.bank} · `}{viewInvoice && `${MONTHS[(viewInvoice.reference_month || 1) - 1]} ${viewInvoice.reference_year}`}
            </DialogDescription>
          </DialogHeader>
          {viewTransactions && viewTransactions.length > 0 ? (
            <div className="space-y-1 text-xs">
              {viewTransactions.map((t: any) => (
                <div key={t.id} className="flex items-center justify-between py-1.5 border-b border-border/50">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Badge variant={t.type === "income" ? "default" : "outline"} className="text-[9px]">
                      {t.type === "income" ? "REC" : "DESP"}
                    </Badge>
                    <span className="truncate text-foreground">{t.description}</span>
                  </div>
                  <span className={`font-mono shrink-0 ml-2 ${t.type === "income" ? "text-green-400" : "text-foreground"}`}>
                    {fmt(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">Nenhum lançamento vinculado.</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" /> Excluir Fatura
            </AlertDialogTitle>
            <AlertDialogDescription>
              Escolha como deseja excluir a fatura <strong>{deleteTarget?.file_name}</strong>:
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 my-2">
            <Button variant="outline" className="w-full justify-start text-sm" onClick={() => confirmDelete(false)}>
              Excluir apenas a fatura (manter lançamentos)
            </Button>
            <Button variant="destructive" className="w-full justify-start text-sm" onClick={() => confirmDelete(true)}>
              Excluir em cascata (remover lançamentos vinculados)
            </Button>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Installment Detection Prompt */}
      <Dialog open={installmentPromptOpen} onOpenChange={setInstallmentPromptOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              Parcelamentos Detectados
            </DialogTitle>
            <DialogDescription>
              Foram identificados {detectedInstallments.length} parcelamento(s) na fatura. Deseja adicioná-los ao controle de Parcelamentos?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {detectedInstallments.map((inst, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-secondary/50 border border-border text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate text-foreground">{inst.description}</p>
                  <p className="text-xs text-muted-foreground">
                    Parcela {inst.installment_number}/{inst.total_installments} · {fmt(inst.amount)}/mês
                  </p>
                </div>
                <Badge variant="secondary" className="text-[10px] shrink-0 ml-2">
                  Total: {fmt(inst.amount * inst.total_installments)}
                </Badge>
              </div>
            ))}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => handleInstallmentAction('skip')}>
              Pular
            </Button>
            <Button onClick={() => handleInstallmentAction('create')}>
              Adicionar ao Parcelamentos
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ModulePageLayout>
  );
};

export default OFCardInvoices;

