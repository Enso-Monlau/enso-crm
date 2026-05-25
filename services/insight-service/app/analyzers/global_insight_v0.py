import pandas as pd
import numpy as np
from typing import Dict, Any, Tuple, List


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

    # Normalizar si vienen en 0–1
    if df["metric_value"].max() <= 1:
        df["metric_value"] = df["metric_value"] * 100

    # Clasificación automática
    df["area"] = df["metric_key"].apply(classify_metric)

    # Promedios por área
    area_means = df.groupby("area")["metric_value"].mean().sort_values(ascending=False)
    strongest = area_means.index[0]
    weakest = area_means.index[-1]

    summaries = []
    area_metrics = []

    for area, group in df.groupby("area"):
        group = group.sort_values("created_at")
        values = group["metric_value"].values

        # Tendencia
        if len(values) >= 2:
            x = np.arange(len(values))
            slope = np.polyfit(x, values, 1)[0]
        else:
            slope = 0

        # Variabilidad
        std = group["metric_value"].std()
        mean = group["metric_value"].mean()
        cv = (std / mean) if mean != 0 else 0

        # --- Interpretación clínica breve ---
        # Tendencia
        if slope > 0.5:
            trend_label = "mejoría progresiva"
            trend_explanation = "indicando consolidación gradual de las habilidades evaluadas."
        elif slope < -0.5:
            trend_label = "descenso leve"
            trend_explanation = "lo que sugiere dificultades recientes o variaciones en el desempeño."
        else:
            trend_label = "rendimiento estable"
            trend_explanation = "manteniéndose dentro de un rango funcional sin cambios significativos."

        # Estabilidad
        if cv < 0.15:
            stability_label = "estabilidad"
            stability_explanation = "con un patrón de ejecución regular entre sesiones."
        else:
            stability_label = "variabilidad"
            stability_explanation = "con oscilaciones que podrían relacionarse con demanda atencional, fatiga o complejidad de la tarea."

        summaries.append(
            f"{area}: {trend_label}, {stability_label}; {trend_explanation} Además, se observa {stability_explanation}"
        )

        # Métricas exportables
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

    # Insight final estilo informe neuropsicológico
    insight_text = (
        "Resumen cognitivo global:\n"
        f"El perfil general muestra un mejor desempeño en **{strongest}**, donde el alumno evidencia un funcionamiento sólido y consistente. "
        f"En contraste, el área de **{weakest}** presenta indicadores que sugieren la conveniencia de un seguimiento más cercano.\n\n"
        "Evolución por dominios cognitivos:\n"
        + "\n".join(f"- {s}" for s in summaries)
        + "\n\nInterpretación general:\n"
        "El patrón global sugiere un rendimiento adecuado en la mayoría de los dominios, con signos de consolidación en algunas habilidades y "
        "variaciones moderadas en otras que podrían estar asociadas a factores como la carga atencional, la fatiga o la complejidad de las tareas. "
        "Se recomienda continuar monitoreando las áreas con mayor variabilidad para favorecer un desarrollo equilibrado."
    )

    return area_metrics, insight_text, 0.97
