# PulseTrack AI — Student Performance & Habit Tracker

> Production-ready Full-Stack MERN + Python FastAPI Machine Learning Capstone System for real-time student performance prediction and burnout risk prevention.

[![Stack: MERN](https://img.shields.io/badge/Stack-MERN-green.svg)](https://react.dev/)
[![ML: FastAPI + scikit-learn](https://img.shields.io/badge/ML-FastAPI%20%7C%20scikit--learn-blue.svg)](https://fastapi.tiangolo.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)

---

## 1. System Architecture & Overview

PulseTrack AI delivers an end-to-end intelligence platform that analyzes student daily lifestyle patterns (`studyHours`, `sleepHours`, `attendancePct`, `previousScore`, `screenTimeHours`) to infer projected exam performance, evaluate burnout risk, and generate prescriptive recommendations.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        PULSETRACK AI ARCHITECTURE                      │
└────────────────────────────────────────────────────────────────────────┘

  [ Client: React + Vite + Tailwind ] (Port 5173)
         │               ▲
         │ (JWT Bearer)  │ JSON Responses
         ▼               │
  [ Backend: Express.js + Node.js (ESM) ] (Port 5000)
         │               │
         ├───────────────┼───────────────┐
         ▼               │               ▼
  [ MongoDB Database ]   │   [ ML Microservice: Python FastAPI ] (Port 8000)
  - Users                │   - RandomForestRegressor (150 trees)
  - HabitLogs (Audit)    │   - LinearRegression (Baseline)
                         │   - Feature Importance Engine
                         │   - Heuristic Fallback Engine
```

### Key Highlights
- **Ensemble ML Regression**: Random Forest Regressor (150 estimators, max depth 12) outperforming Ordinary Least Squares baseline (R²: 0.89+ vs. 0.84, MAE: 2.67 vs. 3.10).
- **Non-Linear Dynamics**: Accurately detects cramming fatigue cliffs and severe cognitive penalties when study hours exceed 9h with <5h of sleep.
- **Interactive "What-If" Habit Simulator**: Smooth slider adjustments with debounced FastAPI inference without persisting intermediate states.
- **Graceful Fault Tolerance**: Automatic heuristic fallback if the Python ML microservice is temporarily offline.
- **Linear & Vercel Aesthetic**: Bento grid layouts, radial score gauges, dark/light theme toggle, and Recharts analytics.

---

## 2. Monorepo Structure

```
pulse-track-ai/
├── client/                     # React + Vite + Tailwind CSS (Port 5173)
│   ├── src/
│   │   ├── components/         # Bento cards, gauges, charts, modals
│   │   ├── context/            # AuthContext & ThemeContext
│   │   ├── pages/              # Dashboard, History, ModelInsights, Auth
│   │   ├── services/           # Axios API client with JWT interceptors
│   │   ├── App.jsx             # React Router layout & toasts
│   │   └── main.jsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── server/                     # Express.js + Mongoose (Port 5000)
│   ├── config/                 # MongoDB database connection
│   ├── middleware/             # JWT auth protection & error handlers
│   ├── models/                 # User & HabitLog schemas
│   ├── routes/                 # Auth & Habit API routes
│   ├── index.js                # Express app entrypoint
│   ├── seed.js                 # 14-day chronological seed script
│   ├── .env.example
│   └── package.json
│
├── ml-service/                 # Python 3.11+ FastAPI (Port 8000)
│   ├── main.py                 # FastAPI microservice with /predict & /metrics
│   ├── train.py                # Synthetic data generator & model benchmark
│   ├── requirements.txt        # Python package dependencies
│   ├── student_habits.csv      # 1,500 record synthetic dataset
│   ├── model.joblib            # Trained Random Forest model binary
│   └── metrics.json            # Model evaluation comparison metrics
│
└── README.md                   # Complete documentation & setup instructions
```

---

## 3. Quick Start & Execution Guide

### Prerequisites
- **Node.js**: v18.0.0+ (Tested on v24)
- **Python**: v3.11+
- **MongoDB**: Local community server (running on `mongodb://127.0.0.1:27017`) or MongoDB Atlas URI

---

### Step 1: Start the Python ML Microservice (Port 8000)

```powershell
# Navigate to ml-service
cd ml-service

# Create Python virtual environment
python -m venv venv

# Activate virtual environment
# On Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run model training and benchmark (generates student_habits.csv, model.joblib, and metrics.json)
python train.py

# Start FastAPI server with live reload on Port 8000
python main.py
```
*Microservice will be active at:* `http://localhost:8000`  
*Interactive Swagger API Docs:* `http://localhost:8000/docs`

---

### Step 2: Start the Express & MongoDB Backend (Port 5000)

Open a second terminal window:

```powershell
# Navigate to server
cd server

# Install Node.js dependencies
npm install

# Configure environment variables (create .env from .env.example)
copy .env.example .env

# Seed the database with the demo account and 14 days of realistic logs
npm run seed

# Start the Express API server on Port 5000
npm start
```
*Backend API will be active at:* `http://localhost:5000`

---

### Step 3: Start the React Frontend (Port 5173)

Open a third terminal window:

```powershell
# Navigate to client
cd client

# Install frontend dependencies
npm install

# Start Vite development server
npm run dev
```
*Frontend will be active at:* `http://localhost:5173`

---

## 4. Demo Login Credentials

You can log in instantly using the **"1-Click Demo Login"** button on the `/login` page or use the pre-seeded credentials:

| Field | Value |
|---|---|
| **Email** | `demo@pulsetrack.ai` |
| **Password** | `Demo@1234` |
| **Historical Data** | 14 days of historical habit logs pre-populated |

---

## 5. API Reference

### Auth Endpoints (`server/routes/authRoutes.js`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Create a new user account | No |
| `POST` | `/api/auth/login` | Authenticate credentials and receive JWT | No |
| `GET` | `/api/auth/me` | Fetch currently authenticated user profile | Bearer JWT |

### Habit Endpoints (`server/routes/habitRoutes.js`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/habits/log` | Validate habits, invoke ML inference, persist log to MongoDB | Bearer JWT |
| `POST` | `/api/habits/simulate` | Proxy slider adjustments to ML service without saving | Bearer JWT |
| `GET` | `/api/habits` | Retrieve all user logs and computed 7-day averages | Bearer JWT |
| `DELETE` | `/api/habits/:id` | Delete a specific habit log | Bearer JWT |
| `DELETE` | `/api/habits/clear-all` | Purge all logs to reset history for real student data | Bearer JWT |
| `POST` | `/api/habits/bulk-import` | Batch-import real student CSV records with live ML prediction | Bearer JWT |
| `GET` | `/api/habits/model-metrics` | Retrieve model benchmark comparison metrics | Bearer JWT |

### ML Microservice Endpoints (`ml-service/main.py`)

| Method | Endpoint | Payload / Description |
|---|---|---|
| `GET` | `/health` | Health check verifying model status |
| `GET` | `/metrics` | Returns comparison benchmark (R², MAE, RMSE) |
| `POST` | `/predict` | Ingests `{ studyHours, sleepHours, attendancePct, previousScore, screenTimeHours }` and returns `{ predictedScore, riskLevel, featureImportance, recommendations }` |

---

## 6. Machine Learning Model Benchmark

Model evaluation conducted on a 1,500 record synthetic dataset with an 80/20 train-test split:

| Model | R² Score | Mean Absolute Error (MAE) | Root Mean Squared Error (RMSE) |
|---|---|---|---|
| **Linear Regression (Baseline)** | 0.8497 | 3.10 pts | 4.09 pts |
| **Random Forest Regressor (Production)** | **0.8916** | **2.67 pts** | **3.48 pts** |
| **Net Improvement** | **+4.9% variance explained** | **-13.9% error reduction** | **-14.9% error reduction** |

### Calibrated Feature Importance
1. **Prior Academic Score (`previousScore`)**: ~36.4%
2. **Daily Study Hours (`studyHours`)**: ~28.2%
3. **Sleep Duration (`sleepHours`)**: ~19.5%
4. **Attendance Rate (`attendancePct`)**: ~10.3%
5. **Screen Time / Distraction (`screenTimeHours`)**: ~5.6%
