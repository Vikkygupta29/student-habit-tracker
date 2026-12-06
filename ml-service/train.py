import sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

import os
import json
from datetime import datetime
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
import joblib

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(CURRENT_DIR, "student_habits.csv")
MODEL_PATH = os.path.join(CURRENT_DIR, "model.joblib")
METRICS_PATH = os.path.join(CURRENT_DIR, "metrics.json")

FEATURE_COLUMNS = [
    "studyHours",
    "sleepHours",
    "attendancePct",
    "previousScore",
    "screenTimeHours",
]

FEATURE_LABELS = {
    "studyHours": "Study Hours",
    "sleepHours": "Sleep Duration",
    "attendancePct": "Attendance Rate",
    "previousScore": "Prior Academic Score",
    "screenTimeHours": "Screen Time / Distraction",
}


def generate_synthetic_dataset(num_records: int = 1500, random_seed: int = 42) -> pd.DataFrame:
    """
    Generates a realistic synthetic dataset capturing non-linear student behavior,
    sleep deprivation penalties, diminishing returns of cramming, and interaction effects.
    """
    np.random.seed(random_seed)

    # 1. Feature distributions
    study_hours = np.clip(np.random.gamma(shape=3.5, scale=1.3, size=num_records), 0.5, 15.5)
    sleep_hours = np.clip(np.random.normal(loc=6.8, scale=1.4, size=num_records), 2.5, 12.5)
    attendance_pct = np.clip(np.random.beta(a=6.0, b=2.0, size=num_records) * 100, 30.0, 100.0)
    previous_score = np.clip(np.random.normal(loc=72.0, scale=14.0, size=num_records), 25.0, 99.0)
    screen_time = np.clip(np.random.gamma(shape=3.0, scale=1.4, size=num_records), 0.5, 14.0)

    exam_scores = []
    for study, sleep, att, prev, screen in zip(
        study_hours, sleep_hours, attendance_pct, previous_score, screen_time
    ):
        # Base foundation: Strong anchor to prior knowledge and baseline potential
        base_foundation = 0.70 * prev + 0.15 * att

        # Sleep dynamics: Severe non-linear cliff below 5h; optimal zone 7.0-9.0h
        if sleep < 5.0:
            sleep_effect = -14.0 + (sleep - 3.0) * 2.2  # severe sleep deprivation
        elif sleep < 7.0:
            sleep_effect = -4.0 + (sleep - 5.0) * 2.0   # mild deficit
        elif sleep <= 9.0:
            sleep_effect = 2.0 + (sleep - 7.0) * 1.5   # optimal cognitive restoration
        else:
            sleep_effect = 4.0 - (sleep - 9.0) * 1.0   # mild oversleeping sluggishness

        # Study hours dynamics with sleep interaction
        effective_capacity = 1.0 if sleep >= 6.5 else max(0.3, (sleep / 6.5))
        if study <= 2.0:
            study_effect = (study * 1.5 - 3.0) * effective_capacity
        elif study <= 7.0:
            study_effect = (study * 1.8 - 3.0) * effective_capacity
        elif study <= 9.5:
            study_effect = (7.0 * 1.8 - 3.0 + (study - 7.0) * 0.9) * effective_capacity
        else:
            # Cramming & Burnout penalty when sleep is inadequate
            cramming_penalty = -2.8 * (study - 9.5) if sleep < 6.0 else 0.2 * (study - 9.5)
            study_effect = (7.0 * 1.8 - 3.0 + 2.5 * 0.9 + cramming_penalty) * effective_capacity

        # Screen time / distraction dynamics
        if screen <= 3.0:
            screen_penalty = 1.5 - (screen * 0.3)
        elif screen <= 5.5:
            screen_penalty = -(screen - 3.0) * 0.8
        else:
            screen_penalty = -2.0 - (screen - 5.5) * 1.4

        # Synergy bonus for balanced high-performing habits
        synergy = 0.0
        if study >= 5.0 and sleep >= 7.0 and att >= 85.0 and screen <= 4.0:
            synergy = 3.5
        elif study >= 4.0 and sleep >= 6.5 and att >= 80.0:
            synergy = 1.5

        noise = np.random.normal(0, 1.4)

        total_score = base_foundation + sleep_effect + study_effect + screen_penalty + synergy + noise
        clamped_score = float(np.clip(total_score, 10.0, 100.0))
        exam_scores.append(round(clamped_score, 1))

    df = pd.DataFrame(
        {
            "studyHours": np.round(study_hours, 1),
            "sleepHours": np.round(sleep_hours, 1),
            "attendancePct": np.round(attendance_pct, 1),
            "previousScore": np.round(previous_score, 1),
            "screenTimeHours": np.round(screen_time, 1),
            "examScore": exam_scores,
        }
    )

    return df


def train_models():
    print("[PulseTrack ML] Generating synthetic dataset (1,500 records)...")
    df = generate_synthetic_dataset(num_records=1500, random_seed=42)
    df.to_csv(DATASET_PATH, index=False)
    print(f"[PulseTrack ML] Dataset saved to {DATASET_PATH}")

    X = df[FEATURE_COLUMNS]
    y = df["examScore"]

    # 80/20 train-test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    # 1. Baseline Model: Linear Regression
    print("[PulseTrack ML] Training Linear Regression baseline...")
    lr_model = LinearRegression()
    lr_model.fit(X_train, y_train)
    lr_pred = lr_model.predict(X_test)

    lr_r2 = float(r2_score(y_test, lr_pred))
    lr_mae = float(mean_absolute_error(y_test, lr_pred))
    lr_rmse = float(np.sqrt(mean_squared_error(y_test, lr_pred)))

    # 2. Production Model: Random Forest Regressor
    print("[PulseTrack ML] Training Random Forest Regressor (n_estimators=150)...")
    rf_model = RandomForestRegressor(
        n_estimators=150,
        max_depth=12,
        min_samples_split=4,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1,
    )
    rf_model.fit(X_train, y_train)
    rf_pred = rf_model.predict(X_test)

    rf_r2 = float(r2_score(y_test, rf_pred))
    rf_mae = float(mean_absolute_error(y_test, rf_pred))
    rf_rmse = float(np.sqrt(mean_squared_error(y_test, rf_pred)))

    # Feature importances normalized to sum to 100%
    raw_importances = rf_model.feature_importances_
    total_imp = np.sum(raw_importances)
    norm_importances = (raw_importances / total_imp) * 100.0

    feature_importance_list = [
        {
            "feature": col,
            "label": FEATURE_LABELS.get(col, col),
            "weight": round(float(norm_importances[i]), 1),
        }
        for i, col in enumerate(FEATURE_COLUMNS)
    ]
    # Sort descending by weight
    feature_importance_list.sort(key=lambda x: x["weight"], reverse=True)

    metrics_payload = {
        "linearRegression": {
            "name": "Linear Regression (Baseline)",
            "r2": round(lr_r2, 4),
            "mae": round(lr_mae, 2),
            "rmse": round(lr_rmse, 2),
        },
        "randomForest": {
            "name": "Random Forest Regressor (Production)",
            "r2": round(rf_r2, 4),
            "mae": round(rf_mae, 2),
            "rmse": round(rf_rmse, 2),
        },
        "comparisonSummary": {
            "r2ImprovementPct": round(((rf_r2 - lr_r2) / max(0.001, lr_r2)) * 100.0, 1),
            "maeReductionPct": round(((lr_mae - rf_mae) / lr_mae) * 100.0, 1),
            "rmseReductionPct": round(((lr_rmse - rf_rmse) / lr_rmse) * 100.0, 1),
            "winner": "Random Forest Regressor",
        },
        "featureImportance": feature_importance_list,
        "datasetSummary": {
            "totalRecords": len(df),
            "trainSplit": len(X_train),
            "testSplit": len(X_test),
            "features": FEATURE_COLUMNS,
            "target": "examScore",
        },
        "trainedAt": datetime.utcnow().isoformat() + "Z",
    }

    # Save metrics JSON
    with open(METRICS_PATH, "w") as f:
        json.dump(metrics_payload, f, indent=2)
    print(f"[PulseTrack ML] Metrics saved to {METRICS_PATH}")

    # Export trained Random Forest model
    joblib.dump(rf_model, MODEL_PATH)
    print(f"[PulseTrack ML] Model exported to {MODEL_PATH}")

    print("\n=== Model Benchmark Results ===")
    print(f"Linear Regression -> R2: {lr_r2:.4f} | MAE: {lr_mae:.2f} | RMSE: {lr_rmse:.2f}")
    print(f"Random Forest     -> R2: {rf_r2:.4f} | MAE: {rf_mae:.2f} | RMSE: {rf_rmse:.2f}")
    print("===============================\n")

    return rf_model, metrics_payload


if __name__ == "__main__":
    train_models()
