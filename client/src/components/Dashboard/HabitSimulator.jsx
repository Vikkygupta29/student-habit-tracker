import React, { useState, useEffect, useRef } from "react";
import { Sliders, Sparkles, RefreshCw, AlertCircle, ArrowRight, Lightbulb } from "lucide-react";
import { simulateHabit } from "../../services/api";
import RiskBadge from "../Common/RiskBadge";

export const HabitSimulator = ({ baselineValues, onApplyToLogModal }) => {
  const [values, setValues] = useState({
    studyHours: baselineValues?.studyHours || 6.5,
    sleepHours: baselineValues?.sleepHours || 7.5,
    attendancePct: baselineValues?.attendancePct || 90,
    previousScore: baselineValues?.previousScore || 75,
    screenTimeHours: baselineValues?.screenTimeHours || 3.5,
  });

  const [simulation, setSimulation] = useState({
    predictedScore: 84.5,
    riskLevel: "Low",
    recommendations: [
      "✨ Healthy equilibrium: 7.5 hours of sleep allows effective memory consolidation.",
      "🧠 Active Testing: Practice solving timed question sets.",
    ],
    isFallback: false,
  });

  const [isSimulating, setIsSimulating] = useState(false);
  const debounceTimer = useRef(null);
  const isFirstMount = useRef(true);

  useEffect(() => {
    if (baselineValues) {
      setValues({
        studyHours: Number(baselineValues.studyHours) || 6.5,
        sleepHours: Number(baselineValues.sleepHours) || 7.5,
        attendancePct: Number(baselineValues.attendancePct) || 90,
        previousScore: Number(baselineValues.previousScore) || 75,
        screenTimeHours: Number(baselineValues.screenTimeHours) || 3.5,
      });
    }
  }, [baselineValues]);

  // Immediate first call, then debounced slider calls
  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    const delay = isFirstMount.current ? 10 : 220;
    isFirstMount.current = false;

    setIsSimulating(true);
    debounceTimer.current = setTimeout(async () => {
      try {
        const res = await simulateHabit(values);
        if (res.success && res.simulation) {
          setSimulation(res.simulation);
        }
      } catch (err) {
        console.warn("Simulation call failed:", err);
      } finally {
        setIsSimulating(false);
      }
    }, delay);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [values]);

  const handleChange = (field, val) => {
    setValues((prev) => ({
      ...prev,
      [field]: parseFloat(val),
    }));
  };

  const resetToBaseline = () => {
    setValues({
      studyHours: 7.0,
      sleepHours: 7.5,
      attendancePct: 92,
      previousScore: 75,
      screenTimeHours: 3.0,
    });
  };

  const sliders = [
    {
      id: "studyHours",
      label: "Daily Study Hours",
      min: 0,
      max: 16,
      step: 0.5,
      unit: "hrs",
      hint: "Target: 6–8 hours daily for consistent progress",
    },
    {
      id: "sleepHours",
      label: "Sleep Duration",
      min: 0,
      max: 14,
      step: 0.5,
      unit: "hrs",
      hint: "Target: 7.5–9 hours for cognitive restoration",
    },
    {
      id: "attendancePct",
      label: "Class Attendance Rate",
      min: 0,
      max: 100,
      step: 1,
      unit: "%",
      hint: "Consistent attendance reinforces lecture comprehension",
    },
    {
      id: "previousScore",
      label: "Prior Academic Score",
      min: 0,
      max: 100,
      step: 1,
      unit: "pts",
      hint: "Benchmark from previous exam or term grade",
    },
    {
      id: "screenTimeHours",
      label: "Screen Time / Distraction",
      min: 0,
      max: 16,
      step: 0.5,
      unit: "hrs",
      hint: "Recreational gaming, social media, and screen exposure",
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/70 p-5 sm:p-6 shadow-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-6 border-b border-slate-100 dark:border-slate-800/60 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Sliders className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              What-If Habit Simulator
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Adjust daily habits to see instant projected exam scores and burnout risk.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={resetToBaseline}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Baseline
          </button>
          {onApplyToLogModal && (
            <button
              onClick={() => onApplyToLogModal(values)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg border border-indigo-200 dark:border-indigo-800/50 transition-colors"
            >
              <span>Use in Log</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sliders Grid */}
        <div className="lg:col-span-7 space-y-5">
          {sliders.map((s) => (
            <div key={s.id} className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {s.label}
                </span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50">
                  {values[s.id]} {s.unit}
                </span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={values[s.id]}
                onChange={(e) => handleChange(s.id, e.target.value)}
                className="w-full"
              />
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                {s.hint}
              </p>
            </div>
          ))}
        </div>

        {/* Live Simulation Output Card */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              Live Score Model
            </span>
            {isSimulating ? (
              <span className="text-[11px] font-mono text-indigo-500 animate-pulse font-semibold">
                calculating...
              </span>
            ) : (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium">
                Live Dynamic
              </span>
            )}
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-[11px] font-medium text-slate-400 uppercase">
                Projected Score
              </p>
              <div className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                {simulation.predictedScore.toFixed(1)}
                <span className="text-sm font-normal text-slate-400"> / 100</span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-slate-400 uppercase mb-1">
                Risk Assessment
              </p>
              <RiskBadge riskLevel={simulation.riskLevel} size="md" />
            </div>
          </div>

          {/* AI Recommendations */}
          <div className="space-y-2 pt-1">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
              Prescriptive Guidance
            </span>
            <div className="space-y-2">
              {simulation.recommendations?.map((rec, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
                >
                  {rec}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HabitSimulator;
