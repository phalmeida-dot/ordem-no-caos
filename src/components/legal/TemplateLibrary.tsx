import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Search, Scale, AlertTriangle, ShoppingCart, Copy, Check, FileText } from 'lucide-react';
import { PETITION_TEMPLATES, type PetitionTemplate, type LegalBranch } from '@/lib/legal-data';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'sonner';

const BRANCH_CONFIG: Record<LegalBranch, { icon: typeof Scale; color: string; label: string }> = {
  civel: { icon: Scale, color: 'text-primary', label: 'Cível' },
  criminal: { icon: AlertTriangle, color: 'text-destructive', label: 'Criminal' },
  consumerista: { icon: ShoppingCart, color: 'text-amber-500', label: 'CDC' },
};

export const TemplateLibrary = () => {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [selected, setSelected] = useState<PetitionTemplate | null>(null);
  const [copied, setCopied] = useState(false);

  const templates = Object.values(PETITION_TEMPLATES).filter(tpl => {
    const matchSearch = !search || tpl.title.toLowerCase().includes(search.toLowerCase()) || tpl.description.toLowerCase().includes(search.toLowerCase());
    const matchBranch = branchFilter === 'all' || tpl.branch === branchFilter;
    return matchSearch && matchBranch;
  });

  const handleCopy = async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(selected.template);
    setCopied(true);
    toast.success(t('legal.copied'));
    setTimeout(() => setCopied(false), 2000);
  };

  const grouped = {
    civel: templates.filter(t => t.branch === 'civel'),
    criminal: templates.filter(t => t.branch === 'criminal'),
    consumerista: templates.filter(t => t.branch === 'consumerista'),
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder={t('legal.searchTemplates')} value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={branchFilter} onValueChange={setBranchFilter}>
          <SelectTrigger className="w-full sm:w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('legal.allBranches')}</SelectItem>
            <SelectItem value="civel">{t('legal.civil')}</SelectItem>
            <SelectItem value="criminal">{t('legal.criminal')}</SelectItem>
            <SelectItem value="consumerista">{t('legal.consumer')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="text-sm text-muted-foreground">
        {templates.length} {t('legal.templatesFound')}
      </div>

      {(branchFilter === 'all' ? ['civel', 'criminal', 'consumerista'] as LegalBranch[] : [branchFilter as LegalBranch]).map(branch => {
        const items = grouped[branch];
        if (!items?.length) return null;
        const cfg = BRANCH_CONFIG[branch];
        const Icon = cfg.icon;
        return (
          <div key={branch} className="space-y-2">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Icon className={`w-4 h-4 ${cfg.color}`} /> {cfg.label} ({items.length})
            </h3>
            <div className="grid gap-2">
              {items.map(tpl => (
                <Card key={tpl.key} className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setSelected(tpl)}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{tpl.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{tpl.description}</p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {tpl.articles.map(a => <Badge key={a} variant="secondary" className="text-[10px]">{a}</Badge>)}
                          <Badge variant="outline" className="text-[10px] text-emerald-600">{tpl.successRate}%</Badge>
                        </div>
                      </div>
                      <FileText className="w-5 h-5 text-muted-foreground shrink-0" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        );
      })}

      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.title}</DialogTitle>
              </DialogHeader>
              <div className="flex flex-wrap gap-2 mb-3">
                {selected.articles.map(a => <Badge key={a} variant="secondary">{a}</Badge>)}
                <Badge variant="outline" className="text-emerald-600">✓ {selected.successRate}% {t('legal.successRate')}</Badge>
                <Badge variant="outline">~{selected.avgDays} {t('legal.days')}</Badge>
              </div>
              <div className="relative">
                <pre className="whitespace-pre-wrap text-sm bg-muted/50 p-4 rounded-lg border max-h-[50vh] overflow-y-auto font-mono leading-relaxed">
                  {selected.template}
                </pre>
                <div className="absolute top-2 right-2">
                  <Button size="sm" variant="secondary" onClick={handleCopy}>
                    {copied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
                    {copied ? t('legal.copied') : t('legal.copy')}
                  </Button>
                </div>
              </div>
              <div className="mt-3 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                <p className="text-xs text-destructive font-medium">⚠️ {t('legal.disclaimer')}</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
