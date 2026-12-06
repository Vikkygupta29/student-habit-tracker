import sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

import os
import json
from contextlib import asynccontextmanager
from typing import List, Dict, Any
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import joblib

from train import (
    CURRENT_DIR,
    MODEL_PATH,
    METRICS_PATH,
    FEATURE_COLUMNS,
    FEATURE_LABELS,
    train_models,
)

# Global in-memory storage for loaded model and metrics
ml_context: Dict[str, Any] = {
    "model": None,
    "metrics": None,
}


def load_or_train_pipeline():
    """Ensure the model and metrics exist, training them if absent."""
    if not os.path.exists(MODEL_PATH) or not os.path.exists(METRICS_PATH):
        print("[PulseTrack FastAPI] Artifacts not found. Training model now...")
        model, metrics = train_models()
        ml_context["model"] = model
        ml_context["metrics"] = metrics
    else:
        print(f"[PulseTrack FastAPI] Loading model from {MODEL_PATH}...")
        ml_context["model"] = joblib.load(MODEL_PATH)
        with open(METRICS_PATH, "r") as f:
            ml_context["metrics"] = json.load(f)
    print("[PulseTrack FastAPI] ML Microservice ready.")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Load or train pipeline
    load_or_train_pipeline()
    yield
    # Teardown logic if needed


app = FastAPI(
    title="PulseTrack AI — ML Microservice",
    description="Student Performance & Habit Tracking Inference Microservice",
    version="1.0.0",
    lifespan=lifespan,
)

# Allowed CORS origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5000",
        "http://127.0.0.1:5000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "*",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class HabitInput(BaseModel):
    studyHours: float = Field(..., ge=0.0, le=16.0, description="Daily study hours (0-16)")
    sleepHours: float = Field(..., ge=0.0, le=14.0, description="Daily sleep hours (0-14)")
    attendancePct: float = Field(..., ge=0.0, le=100.0, description="Attendance percentage (0-100)")
    previousScore: float = Field(..., ge=0.0, le=100.0, description="Prior exam or quiz score (0-100)")
    screenTimeHours: float = Field(..., ge=0.0, le=16.0, description="Leisure screen time in hours (0-16)")


class FeatureImportanceItem(BaseModel):
    feature: str
    label: str
    weight: float


class PredictResponse(BaseModel):
    predictedScore: float
    riskLevel: str
    featureImportance: List[FeatureImportanceItem]
    recommendations: List[str]


def assess_risk_level(predicted_score: float, sleep_hours: float, study_hours: float, screen_time: float, attendance_pct: float) -> str:
    """
    Determines student burnout / academic risk level:
    - High: predictedScore < 50 OR severe sleep deprivation (<5h) OR extreme study without sleep (burnout)
    - Moderate: predictedScore 50-74 OR sleep < 6.5h OR screen time > 7h OR attendance < 75%
    - Low: predictedScore >= 75 with balanced lifestyle
    """
    if predicted_score < 50.0 or sleep_hours < 5.0 or (study_hours >= 11.0 and sleep_hours < 6.0):
        return "High"
    if (
        predicted_score < 75.0
        or sleep_hours < 6.5
        or screen_time > 7.0
        or attendance_pct < 75.0
        or (study_hours > 10.0 and sleep_hours < 6.5)
    ):
        return "Moderate"
    return "Low"


def generate_recommendations(
    study_hours: float,
    sleep_hours: float,
    attendance_pct: float,
    previous_score: float,
    screen_time: float,
    predicted_score: float,
) -> List[str]:
    """Generates 2-3 personalized, high-impact recommendations targeting weakest habits."""
    recs: List[str] = []

    # 1. Sleep deprivation / Burnout checks
    if study_hours >= 10.0 and sleep_hours < 6.0:
        recs.append("⚠️ Burnout alert: High study hours combined with low sleep triggers severe cognitive fatigue. Cap cram sessions at 8 hours and protect 7+ hours of sleep.")
    elif sleep_hours < 6.0:
        recs.append("💤 Sleep Recovery: Increase sleep to 7–8 hours. Memory consolidation occurs during deep sleep, and lack of rest nullifies study gains.")

    # 2. Screen Time / Distraction check
    if screen_time > 6.0:
        recs.append("📱 Digital Detox: Reduce non-essential screen time by 1.5–2 hours to avoid dopamine depletion and improve deep work focus.")

    # 3. Attendance check
    if attendance_pct < 75.0:
        recs.append("🎓 Attendance Boost: Aim for at least 85% attendance. Direct interaction and lecture discussions substantially elevate comprehension.")

    # 4. Study Hours check
    if study_hours < 3.0:
        recs.append("📖 Study Cadence: Gradually increase focused study time to 4–5 hours daily using the Pomodoro technique (50 min focus, 10 min break).")
    elif study_hours > 12.0 and sleep_hours >= 6.0:
        recs.append("⚖️ Pacing: Excessive study hours show diminishing returns. Focus on high-yield active recall and self-testing instead of raw volume.")

    # 5. Previous Score recovery
    if previous_score < 60.0 and len(recs) < 3:
        recs.append("🎯 Foundation Review: Revisit foundational concepts from earlier modules before tackling advanced coursework.")

    # Default fallback / positive reinforcement
    if not recs:
        recs.append("✨ Outstanding Balance: Your sleep, study, and screen habits are well-aligned. Keep this consistent routine into finals week.")
        recs.append("🧠 Active Testing: Incorporate flashcards, mock quizzes, and peer teaching to lock in long-term retention.")

    # Return top 2-3 recommendations
    return recs[:3]


@app.get("/health", tags=["System"])
def health_check():
    return {
        "status": "ok",
        "service": "PulseTrack AI — ML Microservice",
        "modelLoaded": ml_context["model"] is not None,
    }


@app.get("/metrics", tags=["Inference"])
def get_metrics():
    """Returns baseline vs random forest metrics, feature importance, and dataset statistics."""
    if ml_context["metrics"] is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model metrics are not available. Pipeline might still be initializing.",
        )
    return ml_context["metrics"]


@app.post("/predict", response_model=PredictResponse, tags=["Inference"])
def predict(data: HabitInput):
    """
    Accepts 5 student habit features, predicts exam score via trained Random Forest model,
    evaluates burnout risk level, and generates personalized actionable recommendations.
    """
    model = ml_context.get("model")
    metrics = ml_context.get("metrics")

    if model is None or metrics is None:
        load_or_train_pipeline()
        model = ml_context.get("model")
        metrics = ml_context.get("metrics")
        if model is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Machine learning model is currently unavailable.",
            )

    # Prepare input feature DataFrame matching feature column names
    input_df = pd.DataFrame(
        [
            {
                "studyHours": data.studyHours,
                "sleepHours": data.sleepHours,
                "attendancePct": data.attendancePct,
                "previousScore": data.previousScore,
                "screenTimeHours": data.screenTimeHours,
            }
        ]
    )

    try:
        raw_pred = model.predict(input_df)[0]
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Model inference failed: {str(e)}",
        )

    # Clamp predicted score between 0.0 and 100.0, rounded to 1 decimal
    predicted_score = round(float(np.clip(raw_pred, 0.0, 100.0)), 1)

    risk_level = assess_risk_level(
        predicted_score=predicted_score,
        sleep_hours=data.sleepHours,
        study_hours=data.studyHours,
        screen_time=data.screenTimeHours,
        attendance_pct=data.attendancePct,
    )

    feature_importance = metrics.get("featureImportance", [])

    recommendations = generate_recommendations(
        study_hours=data.studyHours,
        sleep_hours=data.sleepHours,
        attendance_pct=data.attendancePct,
        previous_score=data.previousScore,
        screen_time=data.screenTimeHours,
        predicted_score=predicted_score,
    )

    return PredictResponse(
        predictedScore=predicted_score,
        riskLevel=risk_level,
        featureImportance=feature_importance,
        recommendations=recommendations,
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
