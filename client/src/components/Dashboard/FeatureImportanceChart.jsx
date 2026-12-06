import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import { Cpu } from "lucide-react";

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981"];

const CustomBarTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-3 shadow-lg backdrop-blur-sm text-xs space-y-1">
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {data.label || data.feature}
        </span>
        <div className="flex items-center gap-2 font-mono">
          <span className="text-slate-500">Model Weight:</span>
          <span className="font-bold text-indigo-600 dark:text-indigo-400">
            {data.weight}%
          </span>
        </div>
      </div>
    );
  }
  return null;
};

export const FeatureImportanceChart = ({ features = [] }) => {
  // If no features passed, supply default calibrated Random Forest weights
  const data = features.length
    ? features
    : [
        { feature: "previousScore", label: "Prior Academic Score", weight: 36.4 },
        { feature: "studyHours", label: "Study Hours", weight: 28.2 },
        { feature: "sleepHours", label: "Sleep Duration", weight: 19.5 },
        { feature: "attendancePct", label: "Attendance Rate", weight: 10.3 },
        { feature: "screenTimeHours", label: "Screen Time / Distraction", weight: 5.6 },
      ];

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/70 p-5 sm:p-6 shadow-xs">
      <div className="flex items-center gap-2 mb-1">
        <Cpu className="w-4 h-4 text-indigo-500" />
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Factor Weight Breakdown
        </h3>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
        Relative impact weighting of student lifestyle and academic factors in the predictive model.
      </p>

      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              className="stroke-slate-200 dark:stroke-slate-800/60"
              horizontal={false}
            />
            <XAxis
              type="number"
              domain={[0, 45]}
              unit="%"
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={140}
            />
            <Tooltip content={<CustomBarTooltip />} />
            <Bar dataKey="weight" radius={[0, 6, 6, 0]}>
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default FeatureImportanceChart;
