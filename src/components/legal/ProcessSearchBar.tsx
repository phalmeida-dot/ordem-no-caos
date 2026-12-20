import { useState } from 'react';
import { Search, Filter, X, ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type { SearchParams } from '@/hooks/useProcessSearch';

const TIPOS_BUSCA = [
  { value: 'numero', label: 'Número do Processo', placeholder: 'Ex: 0000000-00.0000.0.00.0000' },
  { value: 'nome_parte', label: 'Nome da Parte', placeholder: 'Ex: João da Silva' },
];

function formatCNJNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 20);
  if (digits.length <= 7) return digits;
  let formatted = digits.slice(0, 7);
  if (digits.length > 7) formatted += '-' + digits.slice(7, 9);
  if (digits.length > 9) formatted += '.' + digits.slice(9, 13);
  if (digits.length > 13) formatted += '.' + digits.slice(13, 14);
  if (digits.length > 14) formatted += '.' + digits.slice(14, 16);
  if (digits.length > 16) formatted += '.' + digits.slice(16, 20);
  return formatted;
}

interface Props {
  onSearch: (params: SearchParams) => void;
  loading: boolean;
  onClear: () => void;
}

export function ProcessSearchBar({ onSearch, loading, onClear }: Props) {
  const [tipo, setTipo] = useState('numero');
  const [valor, setValor] = useState('');
  const [apenasAtivos, setApenasAtivos] = useState(false);
  const [apenasRecentes, setApenasRecentes] = useState(false);

  const currentTipo = TIPOS_BUSCA.find(t => t.value === tipo) || TIPOS_BUSCA[0];

  const handleSearch = () => {
    if (!valor.trim()) return;
    onSearch({
      tipo,
      valor: valor.trim(),
      filtros: { apenasAtivos, apenasRecentes },
    });
  };

  const handleClear = () => {
    setValor('');
    setApenasAtivos(false);
    setApenasRecentes(false);
    onClear();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (tipo === 'numero') {
      setValor(formatCNJNumber(e.target.value));
    } else {
      setValor(e.target.value);
    }
  };

  return (
    <div className="space-y-3 sticky top-0 z-10 bg-background pb-3">
      <div className="flex gap-2">
        <Select value={tipo} onValueChange={setTipo}>
          <SelectTrigger className="w-[180px] shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TIPOS_BUSCA.map(t => (
              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder={currentTipo.placeholder}
            value={valor}
            onChange={handleInputChange}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
          />
        </div>

        <Button onClick={handleSearch} disabled={loading || !valor.trim()}>
          {loading ? 'Buscando...' : 'Buscar'}
        </Button>

        {valor && (
          <Button variant="outline" size="icon" onClick={handleClear}>
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="filtros" className="border-none">
          <AccordionTrigger className="py-1 text-xs text-muted-foreground hover:no-underline">
            <span className="flex items-center gap-1">
              <Filter className="w-3 h-3" /> Filtros avançados
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
              <div className="flex items-center gap-2">
                <Checkbox id="ativos" checked={apenasAtivos} onCheckedChange={(c) => setApenasAtivos(!!c)} />
                <Label htmlFor="ativos" className="text-xs">Apenas processos ativos</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="recentes" checked={apenasRecentes} onCheckedChange={(c) => setApenasRecentes(!!c)} />
                <Label htmlFor="recentes" className="text-xs">Com movimentação recente</Label>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
