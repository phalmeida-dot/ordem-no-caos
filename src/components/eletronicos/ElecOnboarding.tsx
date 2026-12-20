import { useState } from "react";
import { MapPin, Search, CheckCircle2, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useElecProfile, useUpsertElecProfile } from "@/hooks/useElectronics";

interface Props {
  onComplete: () => void;
}

const ElecOnboarding = ({ onComplete }: Props) => {
  const { data: profile } = useElecProfile();
  const upsert = useUpsertElecProfile();
  const [cep, setCep] = useState(profile?.cep || "");
  const [city, setCity] = useState(profile?.city || "");
  const [state, setState] = useState(profile?.state || "");
  const [loading, setLoading] = useState(false);
  const [found, setFound] = useState(!!profile?.city);

  const lookupCep = async () => {
    const clean = cep.replace(/\D/g, "");
    if (clean.length !== 8) {
      toast.error("CEP deve ter 8 dígitos");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      if (!res.ok) {
        toast.error("A consulta de CEP fica desligada. Preencha cidade e UF à mão.");
        return;
      }
      const data = await res.json();
      if (data.erro) {
        toast.error("CEP não encontrado");
        return;
      }
      setCity(data.localidade);
      setState(data.uf);
      setFound(true);
      toast.success(`Localização: ${data.localidade}/${data.uf}`);
    } catch {
      toast.error("Erro ao consultar CEP");
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    try {
      await upsert.mutateAsync({ cep: cep.replace(/\D/g, ""), city, state });
      toast.success("Localização salva!");
      onComplete();
    } catch {
      toast.error("Erro ao salvar");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="w-5 h-5 text-primary" />
            Localização & Onboarding
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Informe seu CEP para que possamos personalizar preços, frete estimado e ofertas da sua região.
          </p>

          <div className="flex gap-2">
            <Input
              placeholder="00000-000"
              value={cep}
              onChange={(e) => setCep(e.target.value)}
              maxLength={9}
              className="max-w-[200px]"
            />
            <Button onClick={lookupCep} disabled={loading} variant="outline" size="sm">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Buscar
            </Button>
          </div>

          {found && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/10 border border-primary/20">
              <CheckCircle2 className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  Você está em {city}/{state}
                </p>
                <p className="text-xs text-muted-foreground">
                  Preços incluirão frete estimado para sua região.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground">Cidade</label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Cidade" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Estado</label>
              <Input value={state} onChange={(e) => setState(e.target.value)} placeholder="UF" maxLength={2} />
            </div>
          </div>

          <Button onClick={save} disabled={!city || upsert.isPending} className="w-full">
            {upsert.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Salvar & Analisar Perfil
          </Button>
        </CardContent>
      </Card>

      {profile?.city && (
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">
              📍 Localização atual: <span className="font-medium text-foreground">{profile.city}/{profile.state}</span> · CEP {profile.cep}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ElecOnboarding;
