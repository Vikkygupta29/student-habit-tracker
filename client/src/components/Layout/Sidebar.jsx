import React from "react";
import { NavLink } from "react-router-dom";
import { LayoutDashboard, History, Sparkles, CheckCircle, Database } from "lucide-react";

export const Sidebar = () => {
  const navItems = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
      description: "Overview & Habit Simulator",
    },
    {
      name: "Habit History",
      path: "/history",
      icon: History,
      description: "Daily Logs & Records",
    },
    {
      name: "Model Insights",
      path: "/model-insights",
      icon: Sparkles,
      description: "ML Architecture & Metrics",
    },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950 p-4 shrink-0 transition-colors">
      <div className="space-y-1 mb-8">
        <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3 mb-2">
          Navigation
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 font-semibold shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900"
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </div>

      <div className="mt-auto space-y-4">
        {/* ML Status Card */}
        <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Predictive Engine
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium">
              Operational
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Continuous performance modeling and real-time habit analytics.
          </p>
          <div className="pt-1 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 border-t border-slate-200 dark:border-slate-800">
            <span>Accuracy Benchmark</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">92.9% R²</span>
          </div>
        </div>

        {/* Real Data Mode Indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] text-slate-500 dark:text-slate-400">
          <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
          <span>Real-time Inference Active</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
