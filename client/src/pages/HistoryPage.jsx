import React, { useState, useEffect } from "react";
import { History, Trash2, Filter, Sparkles, Calendar, Clock, AlertCircle, Upload, Download, Trash } from "lucide-react";
import { getHabits, deleteHabit, clearAllHabits } from "../services/api";
import RiskBadge from "../components/Common/RiskBadge";
import SkeletonLoader from "../components/Common/SkeletonLoader";
import toast from "react-hot-toast";

export const HistoryPage = ({ onOpenLogModal, onOpenImportModal, refreshTrigger }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRisk, setFilterRisk] = useState("All");
  const [deletingId, setDeletingId] = useState(null);
  const [clearing, setClearing] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await getHabits();
      if (res.success) {
        setLogs(res.logs || []);
      }
    } catch (err) {
      console.error("Failed to fetch habit history:", err);
      toast.error("Failed to load historical habit records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [refreshTrigger]);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this habit record?")) {
      return;
    }

    try {
      setDeletingId(id);
      const res = await deleteHabit(id);
      if (res.success) {
        setLogs((prev) => prev.filter((item) => item._id !== id));
        toast.success("Habit record deleted.");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to delete habit record.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    if (
      !window.confirm(
        "Are you sure you want to clear all current logs? This allows you to start fresh with real student data."
      )
    ) {
      return;
    }

    setClearing(true);
    try {
      const res = await clearAllHabits();
      if (res.success) {
        setLogs([]);
        toast.success("All logs cleared! Ready for your real student data.");
      }
    } catch (err) {
      toast.error("Failed to clear logs.");
    } finally {
      setClearing(false);
    }
  };

  const handleExportCsv = () => {
    if (logs.length === 0) {
      toast.error("No logs available to export.");
      return;
    }

    const headers = [
      "date",
      "studyHours",
      "sleepHours",
      "attendancePct",
      "previousScore",
      "screenTimeHours",
      "predictedScore",
      "riskLevel",
    ];

    const csvRows = [headers.join(",")];
    logs.forEach((log) => {
      const dateStr = new Date(log.createdAt).toISOString().split("T")[0];
      csvRows.push(
        [
          dateStr,
          log.studyHours,
          log.sleepHours,
          log.attendancePct,
          log.previousScore,
          log.screenTimeHours,
          log.predictedScore,
          log.riskLevel,
        ].join(",")
      );
    });

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `student_habit_history_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Exported records to CSV.");
  };

  const filteredLogs = logs.filter((log) => {
    if (filterRisk === "All") return true;
    return (log.riskLevel || "").toLowerCase() === filterRisk.toLowerCase();
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-500" />
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Habit & Performance History
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Audit trail of recorded student lifestyle habits and model projections.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {logs.length > 0 && (
            <>
              <button
                onClick={handleExportCsv}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium transition-all"
                title="Export all records to CSV"
              >
                <Download className="w-3.5 h-3.5 text-indigo-500" />
                <span>Export CSV</span>
              </button>
              <button
                onClick={handleClearAll}
                disabled={clearing}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900/50 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-medium transition-all"
                title="Clear all logs to start fresh with real data"
              >
                <Trash className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            </>
          )}

          {onOpenImportModal && (
            <button
              onClick={onOpenImportModal}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-all"
            >
              <Upload className="w-3.5 h-3.5 text-indigo-500" />
              <span>Import Real Data</span>
            </button>
          )}

          <button
            onClick={() => onOpenLogModal()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm shadow-indigo-600/30 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>+ Log Habits</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 text-xs font-semibold">
          {["All", "Low", "Moderate", "High"].map((level) => (
            <button
              key={level}
              onClick={() => setFilterRisk(level)}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                filterRisk === level
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {level === "All" ? "All Records" : `${level} Risk`}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          Showing <span className="font-bold text-slate-900 dark:text-white">{filteredLogs.length}</span> of {logs.length} records
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/70 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Predicted Score</th>
                <th className="py-3.5 px-4">Risk Level</th>
                <th className="py-3.5 px-4">Study / Sleep</th>
                <th className="py-3.5 px-4">Attendance</th>
                <th className="py-3.5 px-4">Screen Time</th>
                <th className="py-3.5 px-4">AI Recommendations</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="py-4 px-4">
                      <SkeletonLoader className="h-6 w-full" />
                    </td>
                  </tr>
                ))
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 font-sans">
                    No habit logs match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const date = new Date(log.createdAt);
                  const formatted = date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });

                  return (
                    <tr
                      key={log._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Date */}
                      <td className="py-3.5 px-4 font-sans font-medium text-slate-900 dark:text-white whitespace-nowrap">
                        {formatted}
                      </td>

                      {/* Predicted Score */}
                      <td className="py-3.5 px-4">
                        <span className="font-extrabold text-sm text-indigo-600 dark:text-indigo-400">
                          {Number(log.predictedScore).toFixed(1)}
                        </span>
                        <span className="text-[10px] text-slate-400"> / 100</span>
                      </td>

                      {/* Risk Level Badge */}
                      <td className="py-3.5 px-4 whitespace-nowrap font-sans">
                        <RiskBadge riskLevel={log.riskLevel} size="sm" />
                      </td>

                      {/* Study / Sleep */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          {log.studyHours}h
                        </span>
                        <span className="text-slate-400"> study / </span>
                        <span className="text-amber-500 font-bold">
                          {log.sleepHours}h
                        </span>
                        <span className="text-slate-400"> sleep</span>
                      </td>

                      {/* Attendance */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="text-slate-800 dark:text-slate-200 font-semibold">
                          {log.attendancePct}%
                        </span>
                      </td>

                      {/* Screen Time */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={
                            log.screenTimeHours > 6
                              ? "text-rose-500 font-bold"
                              : "text-slate-700 dark:text-slate-300"
                          }
                        >
                          {log.screenTimeHours}h
                        </span>
                      </td>

                      {/* Recommendations */}
                      <td className="py-3.5 px-4 font-sans max-w-xs text-[11px] text-slate-500 dark:text-slate-400 truncate" title={log.recommendations?.join(" • ")}>
                        {log.recommendations?.[0] || "No recommendations generated"}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleDelete(log._id)}
                          disabled={deletingId === log._id}
                          title="Delete log"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HistoryPage;
