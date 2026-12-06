import React, { useState, useRef } from "react";
import { X, Upload, FileText, Check, AlertCircle, Download } from "lucide-react";
import { bulkImportHabits } from "../../services/api";
import toast from "react-hot-toast";

export const ImportCsvModal = ({ isOpen, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const downloadTemplate = () => {
    const csvContent =
      "date,studyHours,sleepHours,attendancePct,previousScore,screenTimeHours\n" +
      "2026-11-20,6.0,7.5,90,75,3.0\n" +
      "2026-11-21,7.0,8.0,92,78,2.5\n" +
      "2026-11-22,5.5,6.5,88,80,4.0\n" +
      "2026-11-23,8.0,7.0,95,82,2.0\n" +
      "2026-11-24,6.5,7.5,90,82,3.5\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "student_habits_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Downloaded student_habits_template.csv");
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith(".csv")) {
      setErrorMsg("Please upload a valid .csv file.");
      return;
    }

    setFile(selectedFile);
    setErrorMsg(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        const lines = text.split(/\r\n|\n/).filter((line) => line.trim() !== "");
        if (lines.length < 2) {
          setErrorMsg("CSV file is empty or missing data rows.");
          return;
        }

        const headers = lines[0].split(",").map((h) => h.trim());
        const requiredHeaders = ["studyHours", "sleepHours", "attendancePct", "previousScore", "screenTimeHours"];
        const missing = requiredHeaders.filter((req) => !headers.includes(req));

        if (missing.length > 0) {
          setErrorMsg(`Missing required CSV columns: ${missing.join(", ")}`);
          return;
        }

        const rows = [];
        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(",").map((v) => v.trim());
          if (values.length < headers.length) continue;

          const rowObj = {};
          headers.forEach((header, idx) => {
            rowObj[header] = values[idx];
          });

          rows.push({
            date: rowObj.date || new Date().toISOString().split("T")[0],
            studyHours: parseFloat(rowObj.studyHours) || 0,
            sleepHours: parseFloat(rowObj.sleepHours) || 0,
            attendancePct: parseFloat(rowObj.attendancePct) || 0,
            previousScore: parseFloat(rowObj.previousScore) || 0,
            screenTimeHours: parseFloat(rowObj.screenTimeHours) || 0,
          });
        }

        if (rows.length === 0) {
          setErrorMsg("No valid rows could be parsed from the CSV file.");
          return;
        }

        setParsedRows(rows);
      } catch (err) {
        setErrorMsg("Failed to read CSV. Please check formatting.");
      }
    };

    reader.readAsText(selectedFile);
  };

  const handleImport = async () => {
    if (parsedRows.length === 0) return;

    setIsProcessing(true);
    try {
      const res = await bulkImportHabits(parsedRows);
      if (res.success) {
        toast.success(`Imported ${res.count} student records with live predictions!`);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to import student records.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 sm:p-7 overflow-hidden space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Import Real Student Data
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload historical logs or cohort vectors to run live model predictions.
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

        {/* Action Bar / Download template */}
        <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
          <span className="text-slate-600 dark:text-slate-300">
            Need the standardized file format?
          </span>
          <button
            onClick={downloadTemplate}
            type="button"
            className="flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV Template
          </button>
        </div>

        {/* Drop Zone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-950/40"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <FileText className="w-8 h-8 mx-auto text-indigo-500 mb-2 opacity-80" />
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {file ? file.name : "Click to select or drop your student CSV file"}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Columns: date, studyHours, sleepHours, attendancePct, previousScore, screenTimeHours
          </p>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Preview Table */}
        {parsedRows.length > 0 && (
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Preview ({parsedRows.length} records parsed)</span>
              <span className="text-emerald-500">Ready to infer & save</span>
            </div>
            <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              <table className="w-full text-left font-mono">
                <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase text-slate-500 sticky top-0">
                  <tr>
                    <th className="p-2">Date</th>
                    <th className="p-2">Study</th>
                    <th className="p-2">Sleep</th>
                    <th className="p-2">Att. %</th>
                    <th className="p-2">Prior</th>
                    <th className="p-2">Screen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {parsedRows.slice(0, 5).map((r, i) => (
                    <tr key={i} className="text-slate-600 dark:text-slate-300">
                      <td className="p-2">{r.date}</td>
                      <td className="p-2">{r.studyHours}h</td>
                      <td className="p-2">{r.sleepHours}h</td>
                      <td className="p-2">{r.attendancePct}%</td>
                      <td className="p-2">{r.previousScore}</td>
                      <td className="p-2">{r.screenTimeHours}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsedRows.length > 5 && (
                <div className="p-2 text-center text-[10px] text-slate-400 bg-slate-50 dark:bg-slate-900">
                  + {parsedRows.length - 5} more records
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={parsedRows.length === 0 || isProcessing}
            className="flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/30 disabled:opacity-50 transition-all"
          >
            {isProcessing ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Running ML Predictions...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Import & Predict ({parsedRows.length})</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportCsvModal;
