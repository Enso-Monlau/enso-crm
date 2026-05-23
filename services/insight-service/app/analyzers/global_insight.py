import pandas as pd
import numpy as np
from typing import Dict, Any, Tuple, List
import random


COGNITIVE_MAP = {
    "processing_speed": ["avg_response_time_ms", "latency", "reaction_time"],
    "attention": ["omission_rate", "commission_rate", "fatigue_index"],
    "memory": ["accuracy", "avg_correct_notes", "direct_hits", "inverse_hits"],
    "executive_function": ["trend_slope", "coefficient_variation"],
    "visuospatial": ["avg_rotations", "avg_attempts", "solved_rate"],
    "auditory_processing": ["avg_desfase_ms", "avg_rhythm_errors"],
}


def classify_metric(metric_key: str) -> str:
    for area, keys in COGNITIVE_MAP.items():
        if metric_key in keys:
            return area
    return "otros"


def pick(choices):
    return random.choice(choices)


def analyze_global_insight(metrics: List[Dict[str, Any]]) -> Tuple[List[Dict], str, float]:
    if not metrics:
        return [], "No hay suficientes datos para generar un insight global.", 0.0

    df = pd.DataFrame(metrics)

    if "created_at" not in df.columns or "metric_value" not in df.columns:
        return [], "Las métricas no contienen información temporal suficiente.", 0.0

    df["metric_value"] = pd.to_numeric(df["metric_value"], errors="coerce")
    df["created_at"] = pd.to_datetime(df["created_at"], errors="coerce")
    df = df.dropna(subset=["metric_value", "created_at"])

    if df.empty:
        return [], "No hay métricas válidas para generar un insight global.", 0.0

    if df["metric_value"].max() <= 1:
        df["metric_value"] = df["metric_value"] * 100

    df["area"] = df["metric_key"].apply(classify_metric)

    area_means = df.groupby("area")["metric_value"].mean().sort_values(ascending=False)
    strongest = area_means.index[0]
    weakest = area_means.index[-1]

    summaries = []
    area_metrics = []

    for area, group in df.groupby("area"):
        group = group.sort_values("created_at")
        values = group["metric_value"].values

        if len(values) >= 2:
            x = np.arange(len(values))
            slope = np.polyfit(x, values, 1)[0]
        else:
            slope = 0

        std = group["metric_value"].std()
        mean = group["metric_value"].mean()
        cv = (std / mean) if mean != 0 else 0

        # Tendencia → frase variada
        if slope > 0.5:
            trend_text = pick([
                "muestra una mejora progresiva",
                "va en una línea ascendente",
                "presenta avances constantes",
            ])
        elif slope < -0.5:
            trend_text = pick([
                "refleja un ligero descenso",
                "muestra una bajada reciente",
                "presenta una disminución en el rendimiento",
            ])
        else:
            trend_text = pick([
                "se mantiene estable",
                "conserva un nivel regular",
                "no muestra cambios relevantes",
            ])

        # Estabilidad → frase variada
        if cv < 0.15:
            stability_text = pick([
                "con un desempeño parejo entre sesiones",
                "manteniendo regularidad en las tareas",
                "sin fluctuaciones importantes",
            ])
        else:
            stability_text = pick([
                "con variaciones entre sesiones",
                "mostrando altibajos en el rendimiento",
                "con fluctuaciones que pueden depender de la demanda o la atención",
            ])

        summaries.append(f"{area}: {trend_text}, {stability_text}.")

        area_metrics.append({
            "cognitive_area": area,
            "metric_key": "trend_slope",
            "metric_value": float(slope),
            "confidence": 0.9,
        })

        area_metrics.append({
            "cognitive_area": area,
            "metric_key": "coefficient_variation",
            "metric_value": float(cv),
            "confidence": 0.9,
        })

    insight_text = (
        "Resumen cognitivo global:\n"
        f"El alumno destaca en **{strongest}**, donde mantiene un buen rendimiento. "
        f"El área de **{weakest}** requiere mayor atención por su desempeño más bajo o variable.\n\n"
        "Evolución por áreas:\n"
        + "\n".join(f"- {s}" for s in summaries)
        + "\n\nInterpretación general:\n"
        "El perfil global es adecuado, con fortalezas claras y algunas áreas que conviene seguir de cerca "
        "para apoyar un desarrollo equilibrado."
    )

    return area_metrics, insight_text, 0.97
