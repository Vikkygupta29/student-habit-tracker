import mongoose from "mongoose";

const habitLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    studyHours: {
      type: Number,
      required: [true, "Study hours are required"],
      min: [0, "Study hours cannot be negative"],
      max: [16, "Study hours cannot exceed 16"],
    },
    sleepHours: {
      type: Number,
      required: [true, "Sleep hours are required"],
      min: [0, "Sleep hours cannot be negative"],
      max: [14, "Sleep hours cannot exceed 14"],
    },
    attendancePct: {
      type: Number,
      required: [true, "Attendance percentage is required"],
      min: [0, "Attendance cannot be negative"],
      max: [100, "Attendance cannot exceed 100"],
    },
    previousScore: {
      type: Number,
      required: [true, "Previous score is required"],
      min: [0, "Previous score cannot be negative"],
      max: [100, "Previous score cannot exceed 100"],
    },
    screenTimeHours: {
      type: Number,
      required: [true, "Screen time is required"],
      min: [0, "Screen time cannot be negative"],
      max: [16, "Screen time cannot exceed 16"],
    },
    predictedScore: {
      type: Number,
      required: [true, "Predicted score is required"],
      min: [0, "Score cannot be negative"],
      max: [100, "Score cannot exceed 100"],
    },
    riskLevel: {
      type: String,
      required: [true, "Risk level is required"],
      enum: ["Low", "Moderate", "High"],
      default: "Low",
    },
    recommendations: {
      type: [String],
      default: [],
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient user queries sorted by date
habitLogSchema.index({ userId: 1, createdAt: -1 });

const HabitLog = mongoose.model("HabitLog", habitLogSchema);
export default HabitLog;
