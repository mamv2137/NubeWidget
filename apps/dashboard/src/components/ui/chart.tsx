"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ChartDataPoint {
  date: string;
  views: number;
  clicks: number;
  cartAdds: number;
}

const SERIES = [
  { key: "views", label: "Vistas", color: "hsl(220 70% 50%)" },
  { key: "clicks", label: "Clics", color: "hsl(142 70% 45%)" },
  { key: "cartAdds", label: "Carritos", color: "hsl(35 90% 50%)" },
] as const;

function formatDate(dateStr: unknown) {
  if (typeof dateStr !== "string") return String(dateStr ?? "");
  const [, m, d] = dateStr.split("-");
  return `${d}/${m}`;
}

export function EventsAreaChart({ data }: { data: ChartDataPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
        <defs>
          {SERIES.map(({ key, color }) => (
            <linearGradient key={key} id={`grad-${key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.2} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 88%)" />
        <XAxis
          dataKey="date"
          tickFormatter={formatDate}
          tick={{ fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip
          labelFormatter={formatDate}
          contentStyle={{
            borderRadius: "6px",
            border: "1px solid hsl(0 0% 88%)",
            fontSize: "12px",
          }}
        />
        <Legend
          wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }}
          formatter={(value) => SERIES.find((s) => s.key === value)?.label ?? value}
        />
        {SERIES.map(({ key, color }) => (
          <Area
            key={key}
            type="monotone"
            dataKey={key}
            stroke={color}
            strokeWidth={2}
            fill={`url(#grad-${key})`}
            dot={false}
            activeDot={{ r: 4 }}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}
