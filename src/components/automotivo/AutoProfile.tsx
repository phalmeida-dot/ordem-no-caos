import { useState, useEffect } from "react";
import { User, MapPin, Car, Heart, Trash2, Loader2, Plus, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAutoProfile, useSaveAutoProfile, useAutoFavorites, useRemoveFavorite } from "@/hooks/useAutoSearch";
import { toast } from "sonner";

const STATES = ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"];

interface Vehicle {
  model: string;
  year: string;
  km: string;
  fuel?: string;
}

const emptyVehicle = (): Vehicle => ({ model: "", year: "", km: "", fuel: "Gasolina" });

const AutoProfile = () => {
  const { data: profile, isLoading } = useAutoProfile();
  const saveProfile = useSaveAutoProfile();
  const { data: favorites } = useAutoFavorites();
  const removeFav = useRemoveFavorite();

  const [city, setCity] = useState("Manaus");
  const [state, setState] = useState("AM");
  const [vehicles, setVehicles] = useState<Vehicle[]>([{ model: "Honda WR-V", year: "2018", km: "70000", fuel: "Gasolina" }]);
  const [maxPrice, setMaxPrice] = useState("150000");
  const [focus, setFocus] = useState("SUV");

  useEffect(() => {
    if (profile) {
      setCity(profile.city || "Manaus");
      setState(profile.state || "AM");
      const cv = profile.current_vehicle as any;
      if (cv) {
        if (Array.isArray(cv)) {
          setVehicles(cv.map((v: any) => ({
            model: v.model || "", year: v.year?.toString() || "", km: v.km?.toString() || "", fuel: v.fuel || "Gasolina",
          })));
        } else {
          setVehicles([{ model: cv.model || "", year: cv.year?.toString() || "", km: cv.km?.toString() || "", fuel: cv.fuel || "Gasolina" }]);
        }
      }
      const pref = profile.preferences as any;
      if (pref) {
        setMaxPrice(pref.max_price?.toString() || "150000");
        setFocus(pref.focus || "SUV");
      }
    }
  }, [profile]);

  const updateVehicle = (idx: number, field: keyof Vehicle, value: string) => {
    setVehicles(prev => prev.map((v, i) => i === idx ? { ...v, [field]: value } : v));
  };

  const addVehicle = () => {
    if (vehicles.length >= 5) { toast.error("Máximo 5 veículos"); return; }
    setVehicles(prev => [...prev, emptyVehicle()]);
  };

  const removeVehicle = (idx: number) => {
    if (vehicles.length <= 1) return;
    setVehicles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSave = () => {
    const vehicleData = vehicles.map(v => ({
      model: v.model, year: parseInt(v.year) || 0, km: parseInt(v.km) || 0, fuel: v.fuel || "Gasolina",
    }));
    saveProfile.mutate({
      city, state,
      current_vehicle: vehicleData as any,
      preferences: { max_price: parseInt(maxPrice), focus, low_maintenance: true },
    }, {
      onSuccess: () => toast.success("Perfil salvo!"),
      onError: () => toast.error("Erro ao salvar"),
    });
  };

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
        <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
          <User className="w-4 h-4 text-primary" /> Meu Perfil Automotivo
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs flex items-center gap-1"><MapPin className="w-3 h-3" /> Cidade</Label>
            <Input value={city} onChange={e => setCity(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Estado</Label>
            <Select value={state} onValueChange={setState}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
              <Car className="w-3 h-3" /> Meus Veículos ({vehicles.length}/5)
            </h4>
            <Button variant="ghost" size="sm" onClick={addVehicle} className="text-xs h-7 gap-1">
              <Plus className="w-3 h-3" /> Adicionar
            </Button>
          </div>
          <div className="space-y-3">
            {vehicles.map((v, idx) => (
              <div key={idx} className="relative p-3 rounded-lg bg-secondary/30 border border-border/50">
                {vehicles.length > 1 && (
                  <button onClick={() => removeVehicle(idx)}
                    className="absolute top-2 right-2 p-1 rounded-full hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                )}
                <p className="text-[10px] text-muted-foreground mb-2">Veículo {idx + 1}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <div>
                    <Label className="text-xs">Modelo</Label>
                    <Input value={v.model} onChange={e => updateVehicle(idx, "model", e.target.value)} placeholder="Ex: Honda WR-V" />
                  </div>
                  <div>
                    <Label className="text-xs">Ano</Label>
                    <Input type="number" value={v.year} onChange={e => updateVehicle(idx, "year", e.target.value)} />
                  </div>
                  <div>
                    <Label className="text-xs">Km</Label>
                    <Input type="number" value={v.km} onChange={e => updateVehicle(idx, "km", e.target.value)} />
                  </div>
                  <div>
                    <Label className="text-xs">Combustível</Label>
                    <Select value={v.fuel || "Gasolina"} onValueChange={val => updateVehicle(idx, "fuel", val)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["Gasolina", "Etanol", "Flex", "Diesel", "Elétrico", "Híbrido", "GNV"].map(f => (
                          <SelectItem key={f} value={f}>{f}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <h4 className="text-xs font-semibold text-muted-foreground mb-2">Preferências</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Orçamento máximo (R$)</Label>
              <Input type="number" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Foco</Label>
              <Select value={focus} onValueChange={setFocus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["SUV", "Sedan", "Hatch", "Pickup", "Elétrico", "Híbrido", "Compacto"].map(f => (
                    <SelectItem key={f} value={f}>{f}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <Button onClick={handleSave} disabled={saveProfile.isPending} className="w-full mt-4">
          {saveProfile.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
          Salvar Perfil
        </Button>
      </Card>

      {/* Favorites */}
      <Card className="p-5 bg-card/80 backdrop-blur border-border/50">
        <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <Heart className="w-4 h-4 text-primary" /> Veículos Favoritos
        </h3>
        {!favorites || favorites.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            Nenhum favorito ainda. Use a aba Explorar para adicionar.
          </p>
        ) : (
          <div className="space-y-2">
            {favorites.map((f: any) => (
              <div key={f.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                <div>
                  <p className="text-sm font-semibold text-foreground">{f.brand} {f.model}</p>
                  <p className="text-xs text-muted-foreground">{f.year_label} · {f.fuel} · FIPE: {f.fipe_code}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-primary">
                    {f.fipe_price?.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })}
                  </span>
                  <button onClick={() => removeFav.mutate(f.id)}
                    className="p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default AutoProfile;
