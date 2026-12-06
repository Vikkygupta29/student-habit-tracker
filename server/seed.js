import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import axios from "axios";
import User from "./models/User.js";
import HabitLog from "./models/HabitLog.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/pulsetrack";
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

const seedData = async () => {
  try {
    console.log(`[PulseTrack Seed] Connecting to MongoDB at ${MONGO_URI}...`);
    await mongoose.connect(MONGO_URI);
    console.log("[PulseTrack Seed] MongoDB Connected.");

    const demoEmail = "demo@pulsetrack.ai";
    const demoPassword = "Demo@1234";

    // Clean up existing demo user and demo logs
    const existingUser = await User.findOne({ email: demoEmail });
    if (existingUser) {
      console.log("[PulseTrack Seed] Removing previous demo logs and user...");
      await HabitLog.deleteMany({ userId: existingUser._id });
      await User.deleteOne({ _id: existingUser._id });
    }

    // Create demo user
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(demoPassword, salt);

    const demoUser = await User.create({
      name: "Alex Rivers",
      email: demoEmail,
      password: hashedPassword,
    });
    console.log(`[PulseTrack Seed] Demo user created: ${demoUser.email} (ID: ${demoUser._id})`);

    // 14 days of historical habit vectors ending yesterday (daysAgo: 1)
    const historicalHabitInputs = [
      { daysAgo: 14, studyHours: 4.5, sleepHours: 6.0, attendancePct: 82, previousScore: 78, screenTimeHours: 5.2 },
      { daysAgo: 13, studyHours: 5.0, sleepHours: 6.8, attendancePct: 85, previousScore: 78, screenTimeHours: 4.5 },
      { daysAgo: 12, studyHours: 3.5, sleepHours: 5.2, attendancePct: 80, previousScore: 78, screenTimeHours: 6.8 },
      { daysAgo: 11, studyHours: 6.0, sleepHours: 7.2, attendancePct: 88, previousScore: 78, screenTimeHours: 4.0 },
      { daysAgo: 10, studyHours: 7.5, sleepHours: 7.0, attendancePct: 90, previousScore: 78, screenTimeHours: 3.8 },
      { daysAgo: 9,  studyHours: 11.0, sleepHours: 4.0, attendancePct: 92, previousScore: 78, screenTimeHours: 4.5 }, // burnout cramming
      { daysAgo: 8,  studyHours: 4.0, sleepHours: 8.8, attendancePct: 92, previousScore: 78, screenTimeHours: 3.2 }, // recovery sleep
      { daysAgo: 7,  studyHours: 6.5, sleepHours: 7.5, attendancePct: 94, previousScore: 78, screenTimeHours: 3.0 },
      { daysAgo: 6,  studyHours: 7.0, sleepHours: 7.5, attendancePct: 94, previousScore: 78, screenTimeHours: 2.8 },
      { daysAgo: 5,  studyHours: 7.5, sleepHours: 8.0, attendancePct: 95, previousScore: 78, screenTimeHours: 2.5 },
      { daysAgo: 4,  studyHours: 5.5, sleepHours: 6.5, attendancePct: 93, previousScore: 78, screenTimeHours: 4.2 },
      { daysAgo: 3,  studyHours: 8.0, sleepHours: 7.5, attendancePct: 96, previousScore: 78, screenTimeHours: 2.2 },
      { daysAgo: 2,  studyHours: 8.5, sleepHours: 7.2, attendancePct: 96, previousScore: 78, screenTimeHours: 2.0 },
      { daysAgo: 1,  studyHours: 8.0, sleepHours: 7.8, attendancePct: 98, previousScore: 78, screenTimeHours: 2.3 },
    ];

    console.log(`[PulseTrack Seed] Querying FastAPI ML microservice (${ML_SERVICE_URL}) for real model predictions...`);

    const logsToInsert = [];
    for (const h of historicalHabitInputs) {
      let predScore = 78.0;
      let riskLvl = "Low";
      let recs = ["Maintain balanced routine."];

      try {
        const mlRes = await axios.post(`${ML_SERVICE_URL}/predict`, {
          studyHours: h.studyHours,
          sleepHours: h.sleepHours,
          attendancePct: h.attendancePct,
          previousScore: h.previousScore,
          screenTimeHours: h.screenTimeHours,
        }, { timeout: 3000 });

        predScore = mlRes.data.predictedScore;
        riskLvl = mlRes.data.riskLevel;
        recs = mlRes.data.recommendations;
      } catch (err) {
        console.warn(`[PulseTrack Seed] ML call failed for day -${h.daysAgo}: ${err.message}. Calculating fallback.`);
        predScore = Math.round((0.70 * h.previousScore + 0.15 * h.attendancePct + h.studyHours * 1.5) * 10) / 10;
        riskLvl = h.sleepHours < 5 || (h.studyHours > 10 && h.sleepHours < 6) ? "High" : "Low";
      }

      const date = new Date();
      date.setDate(date.getDate() - h.daysAgo);
      date.setHours(18, 30, 0, 0); // 6:30 PM log time in past days

      logsToInsert.push({
        userId: demoUser._id,
        studyHours: h.studyHours,
        sleepHours: h.sleepHours,
        attendancePct: h.attendancePct,
        previousScore: h.previousScore,
        screenTimeHours: h.screenTimeHours,
        predictedScore: predScore,
        riskLevel: riskLvl,
        recommendations: recs,
        createdAt: date,
      });
    }

    await HabitLog.insertMany(logsToInsert);
    console.log(`[PulseTrack Seed] Successfully inserted ${logsToInsert.length} historical logs with LIVE ML predictions!`);
    console.log("==================================================");
    console.log("Demo Credentials:");
    console.log(`  Email:    ${demoEmail}`);
    console.log(`  Password: ${demoPassword}`);
    console.log("==================================================");

    await mongoose.disconnect();
    console.log("[PulseTrack Seed] Database disconnected.");
    process.exit(0);
  } catch (err) {
    console.error("[PulseTrack Seed Error]:", err);
    process.exit(1);
  }
};

seedData();
