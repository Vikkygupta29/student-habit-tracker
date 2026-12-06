import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Moon,
  Clock,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Award,
  Layers,
  Zap,
  Upload,
} from "lucide-react";
import { getHabits, getModelMetrics } from "../services/api";
import KpiBentoCard from "../components/Dashboard/KpiBentoCard";
import RadialScoreGauge from "../components/Dashboard/RadialScoreGauge";
import HabitSimulator from "../components/Dashboard/HabitSimulator";
import PerformanceChart from "../components/Dashboard/PerformanceChart";
import FeatureImportanceChart from "../components/Dashboard/FeatureImportanceChart";
import RiskBadge from "../components/Common/RiskBadge";
import { KpiCardSkeleton } from "../components/Common/SkeletonLoader";

export const DashboardPage = ({ onOpenLogModal, onOpenImportModal, refreshTrigger }) => {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [featureImportance, setFeatureImportance] = useState([]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [habitsRes, metricsRes] = await Promise.all([
        getHabits(),
        getModelMetrics().catch(() => ({ success: false })),
      ]);

      if (habitsRes.success) {
        setLogs(habitsRes.logs || []);
        setStats(habitsRes.stats || null);
      }

      if (metricsRes.success && metricsRes.metrics?.featureImportance) {
        setFeatureImportance(metricsRes.metrics.featureImportance);
      }
    } catch (err) {
      console.error("Dashboard data fetch failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [refreshTrigger]);

  const latestScore = stats?.latestPredictedScore ?? (logs[0]?.predictedScore || 85.0);
  const scoreDelta = stats?.scoreDelta ?? 0;
  const latestRisk = stats?.latestRiskLevel ?? (logs[0]?.riskLevel || "Low");
  const avgStudy = stats?.avgStudyHours7d ?? 6.8;
  const avgSleep = stats?.avgSleepHours7d ?? 7.4;

  const baselineValues = logs[0]
    ? {
        studyHours: logs[0].studyHours,
        sleepHours: logs[0].sleepHours,
        attendancePct: logs[0].attendancePct,
        previousScore: logs[0].previousScore,
        screenTimeHours: logs[0].screenTimeHours,
      }
    : null;

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Student Performance Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Monitor academic velocity, simulate lifestyle adjustments, and predict exam performance.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {onOpenImportModal && (
            <button
              onClick={onOpenImportModal}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-medium transition-all"
            >
              <Upload className="w-4 h-4 text-indigo-500" />
              <span>Import Real Data</span>
            </button>
          )}
          <button
            onClick={() => onOpenLogModal(baselineValues)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-indigo-600/30 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>+ Log Habits</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          <>
            <KpiCardSkeleton />
            <KpiCardSkeleton />
            <KpiCardSkeleton />
            <KpiCardSkeleton />
          </>
        ) : (
          <>
            {/* KPI 1: Predicted Score with Radial Gauge */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/70 p-5 shadow-xs flex flex-col justify-between">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Latest Exam Projection
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700">
                  Predicted Score
                </span>
              </div>
              <div className="py-2">
                <RadialScoreGauge score={latestScore} delta={scoreDelta} size={130} />
              </div>
              <div className="text-center text-[11px] text-slate-400 dark:text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
                High reliability projection based on active habit trajectory
              </div>
            </div>

            {/* KPI 2: Burnout Risk Assessment */}
            <KpiBentoCard
              title="Burnout Risk Status"
              icon={AlertTriangle}
              className="flex flex-col justify-between"
            >
              <div className="space-y-3 py-1">
                <div>
                  <RiskBadge riskLevel={latestRisk} size="lg" />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {latestRisk === "High"
                    ? "Severe sleep deprivation or marathon cramming detected. Cognitive burnout penalty is active."
                    : latestRisk === "Moderate"
                    ? "Slight habit imbalance. Sleep under 6.5h or elevated screen time dampens efficiency."
                    : "Optimal cognitive recovery. Your balance maximizes active recall and test endurance."}
                </p>
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                Evaluated from sleep, study & distraction balance
              </div>
            </KpiBentoCard>

            {/* KPI 3: 7-Day Average Study Hours */}
            <KpiBentoCard
              title="7-Day Avg Study"
              icon={BookOpen}
              value={`${avgStudy}h`}
              subtitle="Daily focused study cadence"
              trend={
                avgStudy >= 6 && avgStudy <= 9
                  ? "✓ In target zone (6–9 hrs)"
                  : avgStudy > 9
                  ? "⚠️ Heavy volume; monitor fatigue"
                  : "↑ Aim for 5+ hours daily"
              }
              className="flex flex-col justify-between"
            >
              <div className="text-[11px] text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800 mt-4">
                Target: 6–8 hours daily for consistent retention
              </div>
            </KpiBentoCard>

            {/* KPI 4: 7-Day Average Sleep */}
            <KpiBentoCard
              title="7-Day Avg Sleep"
              icon={Moon}
              value={`${avgSleep}h`}
              subtitle="Nightly sleep duration"
              trend={
                avgSleep >= 7.0
                  ? "✓ Healthy sleep pattern"
                  : avgSleep >= 6.0
                  ? "🟡 Slightly below optimal"
                  : "🔴 Sleep deficit detected"
              }
              className="flex flex-col justify-between"
            >
              <div className="text-[11px] text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800 mt-4">
                Target: 7–9 hours nightly for memory consolidation
              </div>
            </KpiBentoCard>
          </>
        )}
      </div>

      {/* Interactive "What-If" Habit Simulator */}
      <HabitSimulator
        baselineValues={baselineValues}
        onApplyToLogModal={(simulatedValues) => onOpenLogModal(simulatedValues)}
      />

      {/* Charts Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Trajectory Timeline Chart */}
        <div className="lg:col-span-7">
          <PerformanceChart logs={logs} />
        </div>

        {/* Feature Importance Horizontal Bar Chart */}
        <div className="lg:col-span-5">
          <FeatureImportanceChart features={featureImportance} />
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
