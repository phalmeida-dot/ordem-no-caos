import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { format } from "date-fns";

interface PriceObs {
  observed_at: string;
  price_value: number;
  promotional_price?: number;
}

interface Props {
  data: PriceObs[];
}

const PriceHistoryChart = ({ data }: Props) => {
  if (!data?.length) {
    return <p className="text-sm text-muted-foreground text-center py-4">Sem dados de preço disponíveis</p>;
  }

  const chartData = data
    .sort((a, b) => new Date(a.observed_at).getTime() - new Date(b.observed_at).getTime())
    .map((d) => ({
      date: format(new Date(d.observed_at), "dd/MM"),
      price: d.price_value,
      promo: d.promotional_price || null,
    }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
        <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} tickFormatter={(v) => `R$${v}`} />
        <Tooltip
          formatter={(value: number) => [`R$ ${value.toFixed(2)}`, ""]}
          contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
        />
        <Line type="monotone" dataKey="price" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="promo" stroke="hsl(var(--destructive))" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default PriceHistoryChart;
