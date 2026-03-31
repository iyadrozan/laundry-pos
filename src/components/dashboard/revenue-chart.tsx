"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatRupiah } from "@/lib/utils";

type RevenueChartPoint = {
  date: string;
  label: string;
  revenue: number;
};

type RevenueChartProps = {
  data: RevenueChartPoint[];
};

export function RevenueChart({ data }: RevenueChartProps) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 12, right: 8, left: 8, bottom: 0 }}
        >
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="4 4" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={84}
            tickFormatter={(value: number) => {
              if (value >= 1_000_000) return `Rp${Math.round(value / 1_000_000)}jt`;
              if (value >= 1_000) return `Rp${Math.round(value / 1_000)}rb`;
              return `Rp${value}`;
            }}
            tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
          />
          <Tooltip
            cursor={{ stroke: "var(--color-border)", strokeDasharray: "4 4" }}
            formatter={(value) => [formatRupiah(Number(value ?? 0)), "Revenue"]}
            labelFormatter={(_, payload) => {
              const point = payload?.[0]?.payload as RevenueChartPoint | undefined;
              return point?.date ?? "";
            }}
            contentStyle={{
              borderRadius: 16,
              border: "1px solid var(--color-border)",
              backgroundColor: "var(--color-card)",
              color: "var(--color-card-foreground)",
            }}
          />
          <Line
            type="monotone"
            dataKey="revenue"
            stroke="#0f766e"
            strokeWidth={3}
            dot={{ r: 4, fill: "#0f766e", strokeWidth: 0 }}
            activeDot={{ r: 6, fill: "#115e59", strokeWidth: 0 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
