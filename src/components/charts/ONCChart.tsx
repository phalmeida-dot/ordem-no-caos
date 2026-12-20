import { ReactNode } from "react";
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Componente único de gráficos do Life OS.
 * Todas as cores vêm de tokens semânticos (dark/gold), garantindo
 * consistência visual e compatibilidade com modo claro/escuro.
 */

export const ONC_SERIES_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent))",
  "hsl(var(--chart-3, var(--muted-foreground)))",
  "hsl(var(--destructive))",
];

export interface ONCSeries {
  key: string;
  label?: string;
  color?: string;
}

interface ONCChartProps {
  type?: "area" | "bar" | "line";
  data: Array<Record<string, any>>;
  xKey: string;
  series: ONCSeries[];
  height?: number;
  title?: string;
  subtitle?: string;
  legend?: boolean;
  valueFormatter?: (v: number) => string;
  footer?: ReactNode;
  stacked?: boolean;
}

const axisProps = {
  stroke: "hsl(var(--muted-foreground))",
  tick: { fontSize: 10, fill: "hsl(var(--muted-foreground))" },
  tickLine: false,
  axisLine: false,
};

export function ONCChart({
  type = "area",
  data,
  xKey,
  series,
  height = 240,
  title,
  subtitle,
  legend = false,
  valueFormatter,
  footer,
  stacked = false,
}: ONCChartProps) {
  const tooltip = (
    <Tooltip
      contentStyle={{
        background: "hsl(var(--popover))",
        border: "1px solid hsl(var(--border))",
        borderRadius: 8,
        fontSize: 11,
        color: "hsl(var(--popover-foreground))",
      }}
      formatter={(v: any) => (valueFormatter && typeof v === "number" ? valueFormatter(v) : v)}
    />
  );

  const grid = <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />;

  const body = () => {
    if (type === "bar") {
      return (
        <BarChart data={data}>
          {grid}
          <XAxis dataKey={xKey} {...axisProps} />
          <YAxis {...axisProps} />
          {tooltip}
          {legend && <Legend wrapperStyle={{ fontSize: 10 }} />}
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label ?? s.key}
              stackId={stacked ? "a" : undefined}
              fill={s.color ?? ONC_SERIES_COLORS[i % ONC_SERIES_COLORS.length]}
              radius={[3, 3, 0, 0]}
            />
          ))}
        </BarChart>
      );
    }
    if (type === "line") {
      return (
        <LineChart data={data}>
          {grid}
          <XAxis dataKey={xKey} {...axisProps} />
          <YAxis {...axisProps} />
          {tooltip}
          {legend && <Legend wrapperStyle={{ fontSize: 10 }} />}
          {series.map((s, i) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label ?? s.key}
              stroke={s.color ?? ONC_SERIES_COLORS[i % ONC_SERIES_COLORS.length]}
              strokeWidth={2}
              dot={false}
            />
          ))}
        </LineChart>
      );
    }
    return (
      <AreaChart data={data}>
        <defs>
          {series.map((s, i) => {
            const c = s.color ?? ONC_SERIES_COLORS[i % ONC_SERIES_COLORS.length];
            return (
              <linearGradient key={s.key} id={`onc-grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={c} stopOpacity={0.35} />
                <stop offset="95%" stopColor={c} stopOpacity={0.02} />
              </linearGradient>
            );
          })}
        </defs>
        {grid}
        <XAxis dataKey={xKey} {...axisProps} />
        <YAxis {...axisProps} />
        {tooltip}
        {legend && <Legend wrapperStyle={{ fontSize: 10 }} />}
        {series.map((s, i) => {
          const c = s.color ?? ONC_SERIES_COLORS[i % ONC_SERIES_COLORS.length];
          return (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label ?? s.key}
              stroke={c}
              strokeWidth={2}
              fill={`url(#onc-grad-${s.key})`}
              stackId={stacked ? "a" : undefined}
            />
          );
        })}
      </AreaChart>
    );
  };

  return (
    <Card className="border-border/60">
      <CardContent className="p-4">
        {(title || subtitle) && (
          <div className="mb-3">
            {title && <p className="text-sm font-semibold text-foreground">{title}</p>}
            {subtitle && <p className="text-[11px] text-muted-foreground">{subtitle}</p>}
          </div>
        )}
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            {body()}
          </ResponsiveContainer>
        </div>
        {footer && <div className="mt-3 text-[11px] text-muted-foreground">{footer}</div>}
      </CardContent>
    </Card>
  );
}

export default ONCChart;
