import React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export const RadialScoreGauge = ({ score = 0, delta = 0, size = 140 }) => {
  const clamped = Math.min(100, Math.max(0, Number(score) || 0));
  const strokeWidth = 10;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  let colorClass = "#10b981"; // emerald
  let textColorClass = "text-emerald-500";
  if (clamped < 50) {
    colorClass = "#f43f5e"; // rose
    textColorClass = "text-rose-500";
  } else if (clamped < 75) {
    colorClass = "#f59e0b"; // amber
    textColorClass = "text-amber-500";
  }

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full -rotate-90 transform" viewBox={`0 0 ${size} ${size}`}>
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
          />
          {/* Animated Progress Arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={colorClass}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>

        {/* Center Label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {clamped.toFixed(1)}
          </span>
          <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Score / 100
          </span>
        </div>
      </div>

      {/* Delta indicator pill */}
      {delta !== 0 && (
        <div className="mt-2 flex items-center gap-1 text-xs font-semibold">
          {delta > 0 ? (
            <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="w-3.5 h-3.5" />
              +{delta.toFixed(1)} pts
            </span>
          ) : delta < 0 ? (
            <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400">
              <TrendingDown className="w-3.5 h-3.5" />
              {delta.toFixed(1)} pts
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-slate-500">
              <Minus className="w-3.5 h-3.5" />
              0.0 pts
            </span>
          )}
          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-normal">
            vs prior log
          </span>
        </div>
      )}
    </div>
  );
};

export default RadialScoreGauge;
