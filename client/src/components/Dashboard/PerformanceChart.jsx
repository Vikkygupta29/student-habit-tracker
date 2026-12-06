import React from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { TrendingUp } from "lucide-react";
import RiskBadge from "../Common/RiskBadge";

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-3.5 shadow-lg backdrop-blur-sm text-xs space-y-2">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-2">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {data.formattedDate || label}
          </span>
          <RiskBadge riskLevel={data.riskLevel} size="sm" />
        </div>
        <div className="space-y-1 font-mono">
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Predicted Score:</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">
              {data.predictedScore} pts
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Study Hours:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {data.studyHours}h
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Sleep Hours:</span>
            <span className="font-bold text-amber-500">
              {data.sleepHours}h
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Attendance:</span>
            <span className="text-slate-700 dark:text-slate-300">
              {data.attendancePct}%
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export const PerformanceChart = ({ logs = [] }) => {
  // Format logs chronologically for the timeline chart (oldest to newest)
  const chartData = [...logs]
    .reverse()
    .slice(-14)
    .map((log, index) => {
      const dateObj = new Date(log.createdAt);
      const formattedDate = dateObj.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      return {
        ...log,
        index: index + 1,
        formattedDate,
        predictedScore: Number(log.predictedScore),
        studyHours: Number(log.studyHours),
        sleepHours: Number(log.sleepHours),
      };
    });

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/70 p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-2">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Score Trajectory vs. Study Hours
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Historical correlation over the last 14 logged sessions.
          </p>
        </div>
      </div>

      <div className="h-[280px] w-full">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">
            No logs recorded yet. Start logging your daily habits above.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                className="stroke-slate-200 dark:stroke-slate-800/60"
                vertical={false}
              />
              <XAxis
                dataKey="formattedDate"
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                domain={[40, 100]}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 16]}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }}
                iconType="circle"
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="predictedScore"
                name="Predicted Score"
                stroke="#6366f1"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#scoreGradient)"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="studyHours"
                name="Study Hours"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 3, fill: "#10b981" }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default PerformanceChart;
