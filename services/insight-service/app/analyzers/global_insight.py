import pandas as pd
import numpy as np
import math
from typing import Dict, Any, Tuple, List


def safe_float(x):
    try:
        if x is None or math.isnan(x) or math.isinf(x):
            return 0.0
        return float(x)
    except:
        return 0.0


def analyze_global_insight(metrics: List[Dict[str, Any]]) -> Tuple[List[Dict], str, float]:
    if not metrics:
        return [], "No hay suficientes datos para generar un insight global.", 0.0

    df = pd.DataFrame(metrics)

    if "created_at" not in df.columns:
        return [], "Las métricas no contienen información temporal suficiente.", 0.0

    df["metric_value"] = pd.to_numeric(df["metric_value"], errors="coerce")
    df["created_at"] = pd.to_datetime(df["created_at"], errors="coerce")
    df = df.dropna(subset=["metric_value", "created_at"])

    if df.empty:
        return [], "No hay métricas válidas para generar un insight global.", 0.0

    area_metrics = []
    area_summaries = []

    for area, group in df.groupby("cognitive_area"):
        group = group.sort_values("created_at")
        values = group["metric_value"].values

        # -------------------------
        # 1. Tendencia
        # -------------------------
        if len(values) >= 2:
            x = np.arange(len(values))
            slope = np.polyfit(x, values, 1)[0]

            if slope > 0.5:
                trend_label = "mejorando"
            elif slope < -0.5:
                trend_label = "empeorando"
            else:
                trend_label = "estable"
        else:
            slope = 0.0
            trend_label = None  # No mostrar si no hay datos

        area_metrics.append({
            "cognitive_area": area,
            "metric_key": "trend_slope",
            "metric_value": safe_float(slope),
            "confidence": 0.85,
        })

        # -------------------------
        # 2. Variabilidad
        # -------------------------
        std = safe_float(group["metric_value"].std())
        mean = safe_float(group["metric_value"].mean())
        cv = safe_float(std / mean) if mean != 0 else 0.0

        if cv > 0.25:
            variability_label = "alta variabilidad"
        else:
            variability_label = "estabilidad"

        area_metrics.append({
            "cognitive_area": area,
            "metric_key": "coefficient_variation",
            "metric_value": safe_float(cv),
            "confidence": 0.85,
        })

        # -------------------------
        # 3. Filtrar áreas irrelevantes
        # -------------------------
        # Ocultar áreas sin tendencia y sin variabilidad relevante
        if trend_label is None and variability_label == "estabilidad":
            continue

        # -------------------------
        # 4. Construir frase final
        # -------------------------
        if trend_label and variability_label:
            summary = (
                f"En el área de {area}, el rendimiento muestra una tendencia {trend_label} "
                f"y {variability_label} a lo largo del tiempo."
            )
        elif trend_label:
            summary = f"En el área de {area}, el rendimiento muestra una tendencia {trend_label}."
        else:
            summary = f"En el área de {area}, se observa {variability_label} en el rendimiento."

        area_summaries.append(summary)

    # -------------------------
    # 5. Insight final
    # -------------------------
    if not area_summaries:
        insight_text = (
            "Resumen cognitivo global basado en el historial del alumno:\n\n"
            "No se detectaron tendencias significativas ni variabilidad relevante en las áreas evaluadas."
        )
    else:
        insight_text = (
            "Resumen cognitivo global basado en el historial del alumno:\n\n"
            + "\n".join(area_summaries)
        )

    return area_metrics, insight_text, 0.92
