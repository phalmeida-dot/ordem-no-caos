import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Scale, AlertTriangle, ShoppingCart, ChevronRight, RotateCcw, FileText, Copy, Check, HelpCircle } from 'lucide-react';
import { DECISION_TREE, PETITION_TEMPLATES, type PetitionTemplate } from '@/lib/legal-data';
import { PetitionBuilder } from '@/components/legal/PetitionBuilder';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'sonner';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getSMLimits } from '@/lib/salario-minimo';

const BRANCH_ICONS = {
  civel: Scale,
  criminal: AlertTriangle,
  consumerista: ShoppingCart,
};

const BRANCH_COLORS = {
  civel: 'text-primary',
  criminal: 'text-destructive',
  consumerista: 'text-amber-500',
};

export const DecisionTree = () => {
  const { t } = useLanguage();
  const [history, setHistory] = useState<string[]>(['root']);
  const [selectedTemplate, setSelectedTemplate] = useState<PetitionTemplate | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [copied, setCopied] = useState(false);
  const { sm, sm20, sm40 } = getSMLimits();
  const replaceSM = (s: string) => s.replace('{sm40}', sm40).replace('{sm20}', sm20).replace('{sm}', sm);

  const currentNodeId = history[history.length - 1];
  const currentNode = DECISION_TREE[currentNodeId];

  const handleOption = (nextId: string | null, templateKey?: string) => {
    if (templateKey && PETITION_TEMPLATES[templateKey]) {
      setSelectedTemplate(PETITION_TEMPLATES[templateKey]);
      return;
    }
    if (nextId) {
      setHistory([...history, nextId]);
    }
  };

  const handleBack = () => {
    if (showBuilder) {
      setShowBuilder(false);
      return;
    }
    if (selectedTemplate) {
      setSelectedTemplate(null);
      return;
    }
    if (history.length > 1) {
      setHistory(history.slice(0, -1));
    }
  };

  const handleReset = () => {
    setHistory(['root']);
    setSelectedTemplate(null);
    setShowBuilder(false);
  };

  const handleCopy = async () => {
    if (!selectedTemplate) return;
    await navigator.clipboard.writeText(selectedTemplate.template);
    setCopied(true);
    toast.success(t('legal.copied'));
    setTimeout(() => setCopied(false), 2000);
  };

  // Petition builder mode
  if (showBuilder && selectedTemplate) {
    return (
      <PetitionBuilder
        template={selectedTemplate}
        onBack={handleBack}
        onReset={handleReset}
      />
    );
  }

  // Template preview with option to build
  if (selectedTemplate) {
    const BranchIcon = BRANCH_ICONS[selectedTemplate.branch];
    return (
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleBack}><ArrowLeft className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" onClick={handleReset}><RotateCcw className="w-4 h-4 mr-1" /> {t('legal.restart')}</Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 flex-wrap">
              <BranchIcon className={`w-5 h-5 ${BRANCH_COLORS[selectedTemplate.branch]}`} />
              <CardTitle className="text-lg">{selectedTemplate.title}</CardTitle>
            </div>
            <p className="text-sm text-muted-foreground">{selectedTemplate.description}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {selectedTemplate.articles.map(a => <Badge key={a} variant="secondary">{a}</Badge>)}
              <Badge variant="outline" className="text-emerald-600">✓ {selectedTemplate.successRate}% {t('legal.successRate')}</Badge>
              <Badge variant="outline">~{selectedTemplate.avgDays} {t('legal.days')}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* CTA to build petition */}
            <Button
              onClick={() => setShowBuilder(true)}
              className="w-full h-auto py-4 text-base gap-3"
              size="lg"
            >
              <FileText className="w-5 h-5" />
              📝 Montar minha petição (assistente guiado)
            </Button>

            <div className="relative">
              <details className="group">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                  <ChevronRight className="w-3 h-3 group-open:rotate-90 transition-transform" />
                  Ver modelo completo (template bruto)
                </summary>
                <div className="mt-2 relative">
                  <pre className="whitespace-pre-wrap text-sm bg-muted/50 p-4 rounded-lg border max-h-[40vh] overflow-y-auto font-mono leading-relaxed">
                    {selectedTemplate.template}
                  </pre>
                  <div className="absolute top-2 right-2 flex gap-1">
                    <Button size="sm" variant="secondary" onClick={handleCopy}>
                      {copied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
                      {copied ? t('legal.copied') : t('legal.copy')}
                    </Button>
                  </div>
                </div>
              </details>
            </div>

            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
              <p className="text-xs text-destructive font-medium">⚠️ {t('legal.disclaimer')}</p>
              {selectedTemplate.branch === 'criminal' && (
                <p className="text-xs text-destructive mt-1">🔴 {t('legal.criminalWarning')}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <div className="space-y-4">
      {history.length > 1 && (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleBack}><ArrowLeft className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" onClick={handleReset}><RotateCcw className="w-4 h-4 mr-1" /> {t('legal.restart')}</Button>
        </div>
      )}

      <AnimatePresence mode="wait">
        {currentNode && (
          <motion.div
            key={currentNodeId}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="space-y-4"
          >
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="text-xl flex items-center gap-2">
                  <Scale className="w-5 h-5 text-primary" />
                  {currentNode.question}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {t('legal.step')} {history.length}/{Object.keys(DECISION_TREE).length > 5 ? '3-4' : history.length}
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                {currentNode.options.map((opt, idx) => (
                  <TooltipProvider key={idx} delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-between text-left h-auto py-4 px-4"
                          onClick={() => handleOption(opt.nextId, opt.templateKey)}
                        >
                          <span className="text-sm font-medium">{opt.label}</span>
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        </Button>
                      </TooltipTrigger>
                      {opt.tooltip && (
                        <TooltipContent side="right" className="max-w-[260px] text-xs leading-relaxed p-3">
                          <div className="flex items-start gap-2">
                            <HelpCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                            <span>{opt.tooltip}</span>
                          </div>
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </TooltipProvider>
                ))}
              </CardContent>
            </Card>

            {currentNodeId === 'root' && (
              <TooltipProvider delayDuration={200}>
                <div className="grid grid-cols-3 gap-3">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Card className="p-4 text-center cursor-help hover:bg-muted/50 transition-colors">
                        <Scale className="w-8 h-8 mx-auto text-primary mb-2" />
                        <p className="text-xs font-medium">{t('legal.civil')}</p>
                        <p className="text-[10px] text-muted-foreground">{t('legal.civilDesc')}</p>
                      </Card>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-[280px] text-xs leading-relaxed p-3">
                      <div className="flex items-start gap-2">
                        <HelpCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>{replaceSM(t('legal.civilTooltip'))}</span>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                  
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Card className="p-4 text-center cursor-help hover:bg-muted/50 transition-colors">
                        <AlertTriangle className="w-8 h-8 mx-auto text-destructive mb-2" />
                        <p className="text-xs font-medium">{t('legal.criminal')}</p>
                        <p className="text-[10px] text-muted-foreground">{t('legal.criminalDesc')}</p>
                      </Card>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-[280px] text-xs leading-relaxed p-3">
                      <div className="flex items-start gap-2">
                        <HelpCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                        <span>{t('legal.criminalTooltip')}</span>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                  
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Card className="p-4 text-center cursor-help hover:bg-muted/50 transition-colors">
                        <ShoppingCart className="w-8 h-8 mx-auto text-amber-500 mb-2" />
                        <p className="text-xs font-medium">{t('legal.consumer')}</p>
                        <p className="text-[10px] text-muted-foreground">{t('legal.consumerDesc')}</p>
                      </Card>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-[280px] text-xs leading-relaxed p-3">
                      <div className="flex items-start gap-2">
                        <HelpCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <span>{t('legal.consumerTooltip')}</span>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </div>
              </TooltipProvider>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
