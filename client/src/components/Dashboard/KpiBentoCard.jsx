import React from "react";

export const KpiBentoCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  trend,
  className = "",
  children,
}) => {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/70 p-5 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all ${className}`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          {title}
        </span>
        {Icon && (
          <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      {value !== undefined && value !== null && (
        <div className="space-y-1">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {value}
            </span>
            {badge && <div>{badge}</div>}
          </div>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {subtitle}
            </p>
          )}
          {trend && (
            <div className="text-[11px] font-medium pt-1 text-slate-400 dark:text-slate-500">
              {trend}
            </div>
          )}
        </div>
      )}

      {children}
    </div>
  );
};

export default KpiBentoCard;
