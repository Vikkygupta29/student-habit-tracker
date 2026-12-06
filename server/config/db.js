import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[PulseTrack Server] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`[PulseTrack Server] MongoDB Connection Error: ${error.message}`);
    console.warn("[PulseTrack Server] Ensure MongoDB is running locally or provide a valid MONGO_URI in server/.env");
    // Don't exit forcefully so the API server can still respond to health/metrics or provide clear API errors
  }
};

export default connectDB;
