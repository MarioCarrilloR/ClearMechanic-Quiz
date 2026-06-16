"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface Stat {
  label: string;
  prompt: string;
  correct: number;
  incorrect: number;
}

export function QuestionStatsChart({ data }: { data: Stat[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff20" />
          <XAxis dataKey="label" stroke="#cbd5e1" fontSize={12} />
          <YAxis allowDecimals={false} stroke="#cbd5e1" fontSize={12} />
          <Tooltip
            contentStyle={{
              background: "#1a2744",
              border: "1px solid #ffffff30",
              borderRadius: 8,
              color: "#fff",
            }}
            labelFormatter={(label) => {
              const item = data.find((d) => d.label === label);
              return item ? item.prompt : label;
            }}
          />
          <Legend />
          <Bar dataKey="correct" name="Correctas" fill="#26890c" radius={[4, 4, 0, 0]} />
          <Bar dataKey="incorrect" name="Incorrectas" fill="#e21b3c" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
