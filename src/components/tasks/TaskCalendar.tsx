import { useState, useMemo } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths, isSameDay, isWithinInterval, parseISO } from 'date-fns';
import { ptBR, enUS, es, fr, it, zhCN, ja } from 'date-fns/locale';
import { useLanguage } from '@/contexts/LanguageContext';
import { ChevronLeft, ChevronRight, Flag, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { Demand, STATUS_COLORS, STATUS_I18N_KEYS, PRIORITY_COLORS, PRIORITY_I18N_KEYS } from '@/lib/demands-api';

interface TaskCalendarProps {
  demands: Demand[];
  t: (key: string) => string;
  onTaskClick?: (demand: Demand) => void;
}

const DATE_LOCALES: Record<string, any> = { pt: ptBR, en: enUS, es, fr, it, zh: zhCN, ja };

export const TaskCalendar = ({ demands, t, onTaskClick }: TaskCalendarProps) => {
  const { language } = useLanguage();
  const locale = DATE_LOCALES[language] || ptBR;
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const days = useMemo(() => {
    return eachDayOfInterval({
      start: startOfMonth(currentMonth),
      end: endOfMonth(currentMonth),
    });
  }, [currentMonth]);

  const startDow = getDay(startOfMonth(currentMonth));

  const getTasksForDay = (day: Date) => {
    return demands.filter(d => {
      if (!d.scheduled_start && !d.scheduled_end) return false;
      const start = d.scheduled_start ? parseISO(d.scheduled_start) : null;
      const end = d.scheduled_end ? parseISO(d.scheduled_end) : null;

      if (start && end) {
        return isWithinInterval(day, { start, end });
      }
      if (start) return isSameDay(day, start);
      if (end) return isSameDay(day, end);
      return false;
    });
  };

  const priorityColor = (p: string) => {
    if (p === 'alta') return 'bg-destructive/20 border-destructive/40 text-destructive';
    if (p === 'baixa') return 'bg-muted/50 border-muted-foreground/20 text-muted-foreground';
    return 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400';
  };

  const statusDot = (status: string) => {
    if (status === 'concluido') return 'bg-muted-foreground';
    if (status === 'cancelado') return 'bg-destructive';
    if (status === 'pausado') return 'bg-amber-500';
    if (status === 'desenvolvimento' || status === 'em_andamento') return 'bg-emerald-500';
    return 'bg-primary';
  };

  const dayNames = [t('cal.sun'), t('cal.mon'), t('cal.tue'), t('cal.wed'), t('cal.thu'), t('cal.fri'), t('cal.sat')];

  // Priority list
  const activeDemands = demands
    .filter(d => d.status !== 'concluido' && d.status !== 'cancelado')
    .sort((a, b) => a.priority_order - b.priority_order);

  return (
    <div className="space-y-4">
      {/* Month nav */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <h3 className="text-sm font-semibold capitalize">
          {format(currentMonth, 'MMMM yyyy', { locale })}
        </h3>
        <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4">
        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden">
          {dayNames.map(d => (
            <div key={d} className="bg-secondary p-1.5 text-center text-[10px] font-medium text-muted-foreground">
              {d}
            </div>
          ))}

          {Array.from({ length: startDow }).map((_, i) => (
            <div key={`empty-${i}`} className="bg-card/50 min-h-[80px] p-1" />
          ))}

          {days.map(day => {
            const dayTasks = getTasksForDay(day);
            const isToday = isSameDay(day, new Date());

            return (
              <div key={day.toISOString()} className={cn(
                "bg-card min-h-[80px] p-1 relative",
                isToday && "ring-1 ring-primary/50"
              )}>
                <span className={cn(
                  "text-[10px] font-medium",
                  isToday ? "text-primary font-bold" : "text-muted-foreground"
                )}>
                  {format(day, 'd')}
                </span>

                <div className="mt-0.5 space-y-0.5">
                  {dayTasks.slice(0, 3).map(task => (
                    <TooltipProvider key={task.id}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div
                            onClick={() => onTaskClick?.(task)}
                            className={cn(
                              "flex items-center gap-0.5 rounded px-0.5 py-px text-[9px] truncate cursor-pointer border",
                              priorityColor(task.priority)
                            )}
                          >
                            <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", statusDot(task.status))} />
                            <span className="truncate">{task.title}</span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent className="text-xs max-w-[220px]">
                          <p className="font-medium">{task.title}</p>
                          <p>{t(STATUS_I18N_KEYS[task.status])}</p>
                          <p>{t(PRIORITY_I18N_KEYS[task.priority || 'media'])}</p>
                          {task.scheduled_start && task.scheduled_end && (
                            <p>{format(parseISO(task.scheduled_start), 'dd/MM')} → {format(parseISO(task.scheduled_end), 'dd/MM')}</p>
                          )}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                  {dayTasks.length > 3 && (
                    <span className="text-[8px] text-muted-foreground">+{dayTasks.length - 3}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Priority sidebar */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
            <Flag className="w-3 h-3" /> {t('tasks.priorityList') || 'Fila de Prioridades'}
          </h4>
          {activeDemands.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t('tasks.noDemands')}</p>
          ) : (
            <div className="space-y-1">
              {activeDemands.slice(0, 15).map((d, idx) => (
                <div
                  key={d.id}
                  onClick={() => onTaskClick?.(d)}
                  className="flex items-center gap-2 p-2 rounded-lg bg-card border border-border hover:border-primary/30 cursor-pointer transition-colors text-xs"
                >
                  <span className="text-muted-foreground font-mono w-4 text-center shrink-0">{idx + 1}</span>
                  <div className={cn("w-2 h-2 rounded-full shrink-0", statusDot(d.status))} />
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium text-foreground">{d.title}</p>
                    {d.scheduled_start && (
                      <p className="text-muted-foreground text-[10px]">
                        {format(parseISO(d.scheduled_start), 'dd/MM')}
                        {d.scheduled_end && ` → ${format(parseISO(d.scheduled_end), 'dd/MM')}`}
                      </p>
                    )}
                  </div>
                  <Flag className={cn("w-3 h-3 shrink-0",
                    d.priority === 'alta' ? 'text-destructive' : d.priority === 'baixa' ? 'text-muted-foreground' : 'text-amber-500'
                  )} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
