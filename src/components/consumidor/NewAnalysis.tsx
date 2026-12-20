import { useState, useRef } from "react";
import { Camera, Upload, X, Loader2, Image as ImageIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useAnalyzeProduct } from "@/hooks/useConsumidor";
import { toast } from "@/hooks/use-toast";

interface Props {
  onAnalysisCreated: (runId: string) => void;
}

const NewAnalysis = ({ onAnalysisCreated }: Props) => {
  const { user } = useAuth();
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [barcode, setBarcode] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const analyze = useAnalyzeProduct();

  const addFiles = (newFiles: FileList | null) => {
    if (!newFiles) return;
    const arr = Array.from(newFiles).slice(0, 10 - files.length);
    const validFiles = arr.filter(f => {
      if (!f.type.startsWith("image/")) {
        toast({ title: "Apenas imagens são aceitas", variant: "destructive" });
        return false;
      }
      if (f.size > 10 * 1024 * 1024) {
        toast({ title: "Imagem muito grande (máx 10MB)", variant: "destructive" });
        return false;
      }
      return true;
    });
    setFiles(prev => [...prev, ...validFiles]);
    validFiles.forEach(f => {
      const reader = new FileReader();
      reader.onload = (e) => setPreviews(prev => [...prev, e.target?.result as string]);
      reader.readAsDataURL(f);
    });
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!files.length || !user) return;
    setUploading(true);

    try {
      const imagePaths: string[] = [];

      for (const file of files) {
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error } = await supabase.storage.from("product-images").upload(path, file, {
          contentType: file.type,
        });
        if (error) throw error;
        imagePaths.push(path);
      }

      const result = await analyze.mutateAsync({
        imagePaths,
        barcode: barcode || undefined,
      });

      if (result?.analysisRunId) {
        onAnalysisCreated(result.analysisRunId);
      }
    } catch (err: any) {
      toast({ title: "Erro no upload", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const isProcessing = uploading || analyze.isPending;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Capturar Produto</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Fotografe a frente do produto, código de barras, tabela nutricional ou lista de ingredientes.
            Você pode enviar múltiplas fotos para uma análise mais completa.
          </p>

          {/* Capture buttons */}
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1 gap-2" onClick={() => cameraRef.current?.click()} disabled={isProcessing || files.length >= 10}>
              <Camera className="w-4 h-4" /> Câmera
            </Button>
            <Button variant="outline" className="flex-1 gap-2" onClick={() => fileRef.current?.click()} disabled={isProcessing || files.length >= 10}>
              <Upload className="w-4 h-4" /> Galeria
            </Button>
          </div>

          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => addFiles(e.target.files)} />
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />

          {/* Previews */}
          {previews.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {previews.map((src, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-border">
                  <img src={src} alt={`Preview ${i + 1}`} className="w-full h-full object-cover" />
                  <button
                    onClick={() => removeFile(i)}
                    className="absolute top-1 right-1 p-1 rounded-full bg-destructive text-destructive-foreground"
                    disabled={isProcessing}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {files.length < 10 && (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="aspect-square rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center text-muted-foreground hover:border-primary/50 transition-colors"
                  disabled={isProcessing}
                >
                  <ImageIcon className="w-6 h-6 mb-1" />
                  <span className="text-[10px]">Adicionar</span>
                </button>
              )}
            </div>
          )}

          {/* Barcode */}
          <div>
            <Label className="text-sm">Código de barras (opcional)</Label>
            <Input
              placeholder="Ex: 7891234567890"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value.replace(/\D/g, ""))}
              maxLength={20}
              disabled={isProcessing}
            />
          </div>

          {/* Submit */}
          <Button
            className="w-full gap-2"
            size="lg"
            onClick={handleSubmit}
            disabled={!files.length || isProcessing}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {uploading ? "Enviando imagens..." : "Analisando produto..."}
              </>
            ) : (
              <>
                <Camera className="w-5 h-5" /> Analisar Produto
              </>
            )}
          </Button>

          {/* Processing steps */}
          {isProcessing && (
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>🔄 Enviando imagens para análise...</p>
              <p>🔍 Detectando código de barras e texto (OCR)...</p>
              <p>🧠 Identificando produto com IA...</p>
              <p>🌍 Consultando bases de dados...</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default NewAnalysis;
