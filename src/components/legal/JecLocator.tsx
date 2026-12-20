import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, Phone, Scale, AlertTriangle, ExternalLink, Globe } from 'lucide-react';
import { UF_LIST, JEC_DATABASE, TRIBUNAL_WEBSITES, type JecInfo } from '@/lib/legal-data';
import { useLanguage } from '@/contexts/LanguageContext';

export const JecLocator = () => {
  const { t } = useLanguage();
  const [selectedUf, setSelectedUf] = useState<string>('');
  const [tipoFilter, setTipoFilter] = useState<string>('all');

  const jecs = selectedUf ? (JEC_DATABASE[selectedUf] || []) : [];
  const filtered = tipoFilter === 'all' ? jecs : jecs.filter(j => j.tipo === tipoFilter || j.tipo === 'misto');
  const tribunal = selectedUf ? TRIBUNAL_WEBSITES[selectedUf] : null;

  const tipoIcon = (tipo: JecInfo['tipo']) => {
    if (tipo === 'civel') return <Scale className="w-4 h-4 text-primary" />;
    if (tipo === 'criminal') return <AlertTriangle className="w-4 h-4 text-destructive" />;
    return <Scale className="w-4 h-4 text-amber-500" />;
  };

  const tipoBadge = (tipo: JecInfo['tipo']) => {
    if (tipo === 'civel') return <Badge variant="secondary">{t('legal.civil')}</Badge>;
    if (tipo === 'criminal') return <Badge variant="destructive">{t('legal.criminal')}</Badge>;
    return <Badge variant="outline">{t('legal.mixed')}</Badge>;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <Select value={selectedUf} onValueChange={setSelectedUf}>
          <SelectTrigger className="w-full sm:w-[140px]"><SelectValue placeholder={t('legal.selectUf')} /></SelectTrigger>
          <SelectContent>
            {UF_LIST.map(uf => <SelectItem key={uf} value={uf}>{uf}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={tipoFilter} onValueChange={setTipoFilter}>
          <SelectTrigger className="w-full sm:w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('legal.allTypes')}</SelectItem>
            <SelectItem value="civel">{t('legal.civil')}</SelectItem>
            <SelectItem value="criminal">{t('legal.criminal')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!selectedUf ? (
        <div className="text-center py-12 text-muted-foreground">
          <MapPin className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="text-lg font-medium">{t('legal.selectUfHint')}</p>
          <p className="text-sm">{t('legal.jecCoverage')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Tribunal website card */}
          {tribunal && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium">{tribunal.nome} — {selectedUf}</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" variant="outline" asChild>
                      <a href={tribunal.url} target="_blank" rel="noopener noreferrer" className="gap-1">
                        <ExternalLink className="w-3 h-3" /> Site do Tribunal
                      </a>
                    </Button>
                    {tribunal.listaJec && (
                      <Button size="sm" variant="default" asChild>
                        <a href={tribunal.listaJec} target="_blank" rel="noopener noreferrer" className="gap-1">
                          <Phone className="w-3 h-3" /> Lista de JECs
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {filtered.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-lg">{t('legal.noJecFound')}</p>
              <p className="text-sm">{t('legal.noJecHint')}</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{filtered.length} {t('legal.jecFoundIn')} {selectedUf}</p>
              {filtered.map((jec, idx) => (
                <Card key={idx} className="hover:border-primary/30 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      {tipoIcon(jec.tipo)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <p className="font-medium text-sm">{jec.nome}</p>
                          {tipoBadge(jec.tipo)}
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" /> {jec.endereco}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 shrink-0" /> {jec.telefone}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">{t('legal.district')}: {jec.comarca}</p>
                        {jec.website && (
                          <a href={jec.website} target="_blank" rel="noopener noreferrer" className="text-xs text-primary flex items-center gap-1 mt-1 hover:underline">
                            <ExternalLink className="w-3 h-3" /> Ver detalhes
                          </a>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
};
