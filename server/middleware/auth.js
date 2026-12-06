import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error: "Authentication required. Please provide a valid bearer token in Authorization header.",
    });
  }

  try {
    const secret = process.env.JWT_SECRET || "pulsetrack_jwt_secret_key_production_2026_secure";
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({
        success: false,
        error: "User associated with this token no longer exists.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error(`[PulseTrack Auth Middleware] Token verification failed: ${error.message}`);
    return res.status(401).json({
      success: false,
      error: "Invalid or expired authorization token.",
    });
  }
};
