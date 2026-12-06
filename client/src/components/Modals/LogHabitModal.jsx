import React, { useState, useEffect } from "react";
import { X, Plus, Sparkles, Check } from "lucide-react";
import { logHabit } from "../../services/api";
import toast from "react-hot-toast";

export const LogHabitModal = ({ isOpen, onClose, onSuccess, initialValues }) => {
  const [formData, setFormData] = useState({
    studyHours: 6.0,
    sleepHours: 7.5,
    attendancePct: 90,
    previousScore: 75,
    screenTimeHours: 3.5,
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialValues) {
      setFormData({
        studyHours: initialValues.studyHours ?? 6.0,
        sleepHours: initialValues.sleepHours ?? 7.5,
        attendancePct: initialValues.attendancePct ?? 90,
        previousScore: initialValues.previousScore ?? 75,
        screenTimeHours: initialValues.screenTimeHours ?? 3.5,
      });
    }
  }, [initialValues]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: parseFloat(value) || 0,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await logHabit(formData);
      if (res.success) {
        toast.success(
          `Saved! Projected Exam Score: ${res.log.predictedScore} (${res.log.riskLevel} Risk)`
        );
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err) {
      const errorMsg =
        err.response?.data?.error || "Failed to log daily habits. Please verify inputs.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 sm:p-7 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Log Daily Habits
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Record your daily lifestyle factors to update your projected exam score.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Study Hours */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Study Hours (0–16)
              </label>
              <input
                type="number"
                name="studyHours"
                min="0"
                max="16"
                step="0.5"
                required
                value={formData.studyHours}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono"
              />
            </div>

            {/* Sleep Hours */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Sleep Hours (0–14)
              </label>
              <input
                type="number"
                name="sleepHours"
                min="0"
                max="14"
                step="0.5"
                required
                value={formData.sleepHours}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono"
              />
            </div>

            {/* Attendance % */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Attendance % (0–100)
              </label>
              <input
                type="number"
                name="attendancePct"
                min="0"
                max="100"
                step="1"
                required
                value={formData.attendancePct}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono"
              />
            </div>

            {/* Previous Score */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Previous Score (0–100)
              </label>
              <input
                type="number"
                name="previousScore"
                min="0"
                max="100"
                step="1"
                required
                value={formData.previousScore}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono"
              />
            </div>

            {/* Screen Time Hours */}
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Screen Time / Distraction (0–16 hrs)
              </label>
              <input
                type="number"
                name="screenTimeHours"
                min="0"
                max="16"
                step="0.5"
                required
                value={formData.screenTimeHours}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono"
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/30 disabled:opacity-50 transition-all"
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Inferring & Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Submit Daily Log</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LogHabitModal;
