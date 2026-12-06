import React from "react";
import { ShieldAlert, ShieldCheck, AlertTriangle } from "lucide-react";

export const RiskBadge = ({ riskLevel, size = "md", showIcon = true }) => {
  const level = (riskLevel || "Low").toLowerCase();

  const configs = {
    high: {
      label: "High Risk",
      bg: "bg-rose-500/10 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-500/20 dark:border-rose-800/40",
      dot: "bg-rose-500",
      icon: ShieldAlert,
    },
    moderate: {
      label: "Moderate Risk",
      bg: "bg-amber-500/10 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-500/20 dark:border-amber-800/40",
      dot: "bg-amber-500",
      icon: AlertTriangle,
    },
    low: {
      label: "Low Risk",
      bg: "bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 dark:border-emerald-800/40",
      dot: "bg-emerald-500",
      icon: ShieldCheck,
    },
  };

  const current = configs[level] || configs.low;
  const IconComponent = current.icon;

  const sizeClasses = {
    sm: "text-xs px-2 py-0.5 gap-1.5",
    md: "text-xs px-2.5 py-1 gap-1.5 font-medium",
    lg: "text-sm px-3.5 py-1.5 gap-2 font-medium",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border ${current.bg} ${sizeClasses[size]} transition-all`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${current.dot} animate-pulse`} />
      {showIcon && <IconComponent className={size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} />}
      <span>{current.label}</span>
    </span>
  );
};

export default RiskBadge;
