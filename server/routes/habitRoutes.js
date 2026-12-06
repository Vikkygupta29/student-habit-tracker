import express from "express";
import { body, validationResult } from "express-validator";
import axios from "axios";
import HabitLog from "../models/HabitLog.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

// Fallback inference calculation if Python ML microservice is temporarily offline
const runFallbackInference = ({
  studyHours,
  sleepHours,
  attendancePct,
  previousScore,
  screenTimeHours,
}) => {
  const base = 0.70 * previousScore + 0.15 * attendancePct;
  const sleepFactor = sleepHours < 5 ? -14 + (sleepHours - 3) * 2.2 : sleepHours < 7 ? -4 + (sleepHours - 5) * 2.0 : 2.0 + (Math.min(9, sleepHours) - 7) * 1.5;
  const studyFactor = studyHours <= 2 ? (studyHours * 1.5 - 3) : studyHours <= 7 ? (studyHours * 1.8 - 3) : (7 * 1.8 - 3 + (studyHours - 7) * 0.9);
  const screenPenalty = screenTimeHours <= 3 ? 1.5 - screenTimeHours * 0.3 : screenTimeHours <= 5.5 ? -(screenTimeHours - 3) * 0.8 : -2.0 - (screenTimeHours - 5.5) * 1.4;

  const rawScore = base + sleepFactor + studyFactor + screenPenalty;
  const predictedScore = Math.round(Math.min(100, Math.max(10, rawScore)) * 10) / 10;

  let riskLevel = "Low";
  if (predictedScore < 50 || sleepHours < 5 || (studyHours >= 10 && sleepHours < 6)) {
    riskLevel = "High";
  } else if (predictedScore < 75 || sleepHours < 6.5 || screenTimeHours > 6.5 || attendancePct < 75) {
    riskLevel = "Moderate";
  }

  const recommendations = [];
  if (sleepHours < 6) {
    recommendations.push("💤 Sleep Recovery: Prioritize getting at least 7-8 hours of restful sleep to optimize memory consolidation.");
  }
  if (studyHours > 10 && sleepHours < 6) {
    recommendations.push("⚠️ Burnout alert: High study hours combined with low sleep triggers severe cognitive fatigue. Cap cram sessions at 8 hours.");
  } else if (studyHours < 3) {
    recommendations.push("📖 Study Cadence: Increase focused study to 4+ hours daily using the Pomodoro technique.");
  }
  if (screenTimeHours > 6) {
    recommendations.push("📱 Digital Detox: Reduce recreational screen time by 1.5–2 hours to sharpen attention span.");
  }
  if (attendancePct < 75) {
    recommendations.push("🎓 Attendance Boost: Aim for at least 85% attendance to avoid missing key lectures.");
  }
  if (recommendations.length === 0) {
    recommendations.push("✨ Outstanding Routine: Your sleep and study rhythms are well-balanced.");
    recommendations.push("🧠 Active Testing: Incorporate active recall and practice problems before the exam.");
  }

  const defaultFeatureImportance = [
    { feature: "previousScore", label: "Prior Academic Score", weight: 41.4 },
    { feature: "studyHours", label: "Study Hours", weight: 25.1 },
    { feature: "sleepHours", label: "Sleep Duration", weight: 21.8 },
    { feature: "attendancePct", label: "Attendance Rate", weight: 6.0 },
    { feature: "screenTimeHours", label: "Screen Time / Distraction", weight: 5.7 },
  ];

  return {
    predictedScore,
    riskLevel,
    recommendations: recommendations.slice(0, 3),
    featureImportance: defaultFeatureImportance,
    isFallback: true,
  };
};

// Common validation chain for habit inputs
const habitValidation = [
  body("studyHours")
    .isFloat({ min: 0, max: 16 })
    .withMessage("Study hours must be between 0 and 16"),
  body("sleepHours")
    .isFloat({ min: 0, max: 14 })
    .withMessage("Sleep hours must be between 0 and 14"),
  body("attendancePct")
    .isFloat({ min: 0, max: 100 })
    .withMessage("Attendance percentage must be between 0 and 100"),
  body("previousScore")
    .isFloat({ min: 0, max: 100 })
    .withMessage("Previous score must be between 0 and 100"),
  body("screenTimeHours")
    .isFloat({ min: 0, max: 16 })
    .withMessage("Screen time must be between 0 and 16"),
];

// @route   POST /api/habits/log
// @desc    Validate inputs, invoke ML prediction, persist log to MongoDB
// @access  Private
router.post("/log", protect, habitValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: errors.array().map((e) => e.msg).join(", "),
      });
    }

    const { studyHours, sleepHours, attendancePct, previousScore, screenTimeHours } = req.body;

    let mlResult;
    try {
      const mlResponse = await axios.post(
        `${ML_SERVICE_URL}/predict`,
        {
          studyHours: Number(studyHours),
          sleepHours: Number(sleepHours),
          attendancePct: Number(attendancePct),
          previousScore: Number(previousScore),
          screenTimeHours: Number(screenTimeHours),
        },
        { timeout: 3500 }
      );
      mlResult = mlResponse.data;
    } catch (mlErr) {
      console.warn(
        `[PulseTrack Server] ML Service unavailable at ${ML_SERVICE_URL}. Using graceful fallback heuristic. Reason: ${mlErr.message}`
      );
      mlResult = runFallbackInference({
        studyHours: Number(studyHours),
        sleepHours: Number(sleepHours),
        attendancePct: Number(attendancePct),
        previousScore: Number(previousScore),
        screenTimeHours: Number(screenTimeHours),
      });
    }

    const habitLog = await HabitLog.create({
      userId: req.user._id,
      studyHours: Number(studyHours),
      sleepHours: Number(sleepHours),
      attendancePct: Number(attendancePct),
      previousScore: Number(previousScore),
      screenTimeHours: Number(screenTimeHours),
      predictedScore: mlResult.predictedScore,
      riskLevel: mlResult.riskLevel,
      recommendations: mlResult.recommendations,
    });

    return res.status(201).json({
      success: true,
      log: habitLog,
      featureImportance: mlResult.featureImportance || [],
      isFallback: mlResult.isFallback || false,
    });
  } catch (err) {
    next(err);
  }
});

// @route   POST /api/habits/simulate
// @desc    Simulate "What-If" habit adjustments via ML without persisting to DB
// @access  Private
router.post("/simulate", protect, habitValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: errors.array().map((e) => e.msg).join(", "),
      });
    }

    const { studyHours, sleepHours, attendancePct, previousScore, screenTimeHours } = req.body;

    let mlResult;
    try {
      const mlResponse = await axios.post(
        `${ML_SERVICE_URL}/predict`,
        {
          studyHours: Number(studyHours),
          sleepHours: Number(sleepHours),
          attendancePct: Number(attendancePct),
          previousScore: Number(previousScore),
          screenTimeHours: Number(screenTimeHours),
        },
        { timeout: 3500 }
      );
      mlResult = mlResponse.data;
    } catch (mlErr) {
      console.warn(
        `[PulseTrack Server] ML Service unavailable for simulation. Using fallback: ${mlErr.message}`
      );
      mlResult = runFallbackInference({
        studyHours: Number(studyHours),
        sleepHours: Number(sleepHours),
        attendancePct: Number(attendancePct),
        previousScore: Number(previousScore),
        screenTimeHours: Number(screenTimeHours),
      });
    }

    return res.status(200).json({
      success: true,
      simulation: {
        predictedScore: mlResult.predictedScore,
        riskLevel: mlResult.riskLevel,
        featureImportance: mlResult.featureImportance || [],
        recommendations: mlResult.recommendations || [],
        isFallback: mlResult.isFallback || false,
      },
    });
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/habits
// @desc    Fetch all logs for authenticated user and calculate 7-day stats
// @access  Private
router.get("/", protect, async (req, res, next) => {
  try {
    const logs = await HabitLog.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    // Compute metrics and 7-day averages
    const totalLogs = logs.length;
    const recentSeven = logs.slice(0, 7);

    const calculateAvg = (items, key) => {
      if (!items.length) return 0;
      const sum = items.reduce((acc, curr) => acc + (Number(curr[key]) || 0), 0);
      return Math.round((sum / items.length) * 10) / 10;
    };

    const latestLog = logs[0] || null;
    const previousLog = logs[1] || null;

    const scoreDelta =
      latestLog && previousLog
        ? Math.round((latestLog.predictedScore - previousLog.predictedScore) * 10) / 10
        : 0;

    const stats = {
      totalLogs,
      latestPredictedScore: latestLog ? latestLog.predictedScore : null,
      scoreDelta,
      latestRiskLevel: latestLog ? latestLog.riskLevel : "None",
      avgStudyHours7d: calculateAvg(recentSeven, "studyHours"),
      avgSleepHours7d: calculateAvg(recentSeven, "sleepHours"),
      avgAttendancePct7d: calculateAvg(recentSeven, "attendancePct"),
      avgScreenTimeHours7d: calculateAvg(recentSeven, "screenTimeHours"),
      avgPredictedScore7d: calculateAvg(recentSeven, "predictedScore"),
    };

    return res.status(200).json({
      success: true,
      logs,
      stats,
    });
  } catch (err) {
    next(err);
  }
});

// @route   DELETE /api/habits/clear-all
// @desc    Clear all logs for authenticated user to start fresh with real data
// @access  Private
router.delete("/clear-all", protect, async (req, res, next) => {
  try {
    const result = await HabitLog.deleteMany({ userId: req.user._id });
    return res.status(200).json({
      success: true,
      message: `Cleared ${result.deletedCount} logs. Ready for real student data.`,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    next(err);
  }
});

// @route   POST /api/habits/bulk-import
// @desc    Import real student records from CSV, run ML prediction on each, and save to MongoDB
// @access  Private
router.post("/bulk-import", protect, async (req, res, next) => {
  try {
    const { records } = req.body;
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid array of student habit records to import.",
      });
    }

    const logsToSave = [];
    for (const item of records) {
      const studyHours = Math.min(16, Math.max(0, parseFloat(item.studyHours) || 0));
      const sleepHours = Math.min(14, Math.max(0, parseFloat(item.sleepHours) || 0));
      const attendancePct = Math.min(100, Math.max(0, parseFloat(item.attendancePct) || 0));
      const previousScore = Math.min(100, Math.max(0, parseFloat(item.previousScore) || 0));
      const screenTimeHours = Math.min(16, Math.max(0, parseFloat(item.screenTimeHours) || 0));

      let mlResult;
      try {
        const mlRes = await axios.post(
          `${ML_SERVICE_URL}/predict`,
          { studyHours, sleepHours, attendancePct, previousScore, screenTimeHours },
          { timeout: 3500 }
        );
        mlResult = mlRes.data;
      } catch (err) {
        mlResult = runFallbackInference({ studyHours, sleepHours, attendancePct, previousScore, screenTimeHours });
      }

      const logDate = item.date ? new Date(item.date) : new Date();

      logsToSave.push({
        userId: req.user._id,
        studyHours,
        sleepHours,
        attendancePct,
        previousScore,
        screenTimeHours,
        predictedScore: mlResult.predictedScore,
        riskLevel: mlResult.riskLevel,
        recommendations: mlResult.recommendations,
        createdAt: isNaN(logDate.getTime()) ? new Date() : logDate,
      });
    }

    const inserted = await HabitLog.insertMany(logsToSave);

    return res.status(201).json({
      success: true,
      message: `Successfully processed and imported ${inserted.length} real student records.`,
      count: inserted.length,
    });
  } catch (err) {
    next(err);
  }
});

// @route   DELETE /api/habits/:id
// @desc    Delete a specific habit log owned by the user
// @access  Private
router.delete("/:id", protect, async (req, res, next) => {
  try {
    const { id } = req.params;

    const log = await HabitLog.findOne({ _id: id, userId: req.user._id });
    if (!log) {
      return res.status(404).json({
        success: false,
        error: "Habit log not found or you do not have permission to delete it.",
      });
    }

    await HabitLog.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Habit log deleted successfully.",
      deletedId: id,
    });
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/habits/model-metrics
// @desc    Proxy FastAPI /metrics or return fallback benchmark stats
// @access  Private
router.get("/model-metrics", protect, async (req, res, next) => {
  try {
    try {
      const mlResponse = await axios.get(`${ML_SERVICE_URL}/metrics`, {
        timeout: 3500,
      });
      return res.status(200).json({
        success: true,
        metrics: mlResponse.data,
      });
    } catch (mlErr) {
      console.warn(
        `[PulseTrack Server] ML Service unavailable for metrics. Returning fallback metrics: ${mlErr.message}`
      );
      const fallbackMetrics = {
        linearRegression: {
          name: "Linear Regression (Baseline)",
          r2: 0.8934,
          mae: 2.70,
          rmse: 3.59,
        },
        randomForest: {
          name: "Random Forest Regressor (Production)",
          r2: 0.9288,
          mae: 2.17,
          rmse: 2.93,
        },
        comparisonSummary: {
          r2ImprovementPct: 4.0,
          maeReductionPct: 19.3,
          rmseReductionPct: 18.3,
          winner: "Random Forest Regressor",
        },
        featureImportance: [
          { feature: "previousScore", label: "Prior Academic Score", weight: 41.4 },
          { feature: "studyHours", label: "Study Hours", weight: 25.1 },
          { feature: "sleepHours", label: "Sleep Duration", weight: 21.8 },
          { feature: "attendancePct", label: "Attendance Rate", weight: 6.0 },
          { feature: "screenTimeHours", label: "Screen Time / Distraction", weight: 5.7 },
        ],
        datasetSummary: {
          totalRecords: 1500,
          trainSplit: 1200,
          testSplit: 300,
          features: ["studyHours", "sleepHours", "attendancePct", "previousScore", "screenTimeHours"],
          target: "examScore",
        },
        isFallback: true,
      };

      return res.status(200).json({
        success: true,
        metrics: fallbackMetrics,
      });
    }
  } catch (err) {
    next(err);
  }
});

export default router;
