import pandas as pd
import numpy as np
from typing import Dict, Any, Tuple, List


def analyze_global_insight(metrics: List[Dict[str, Any]]) -> Tuple[List[Dict], str, float]:
    """
    metrics = lista de registros de enso_game_metrics del alumno.
    Cada registro contiene:
        - cognitive_area
        - metric_key
        - metric_value
        - created_at
    """

    if not metrics:
        return [], "No hay suficientes datos para generar un insight global.", 0.0

    # Convertimos a DataFrame
    df = pd.DataFrame(metrics)

    # Asegurar tipos
    df["metric_value"] = pd.to_numeric(df["metric_value"], errors="coerce")
    df["created_at"] = pd.to_datetime(df["created_at"])

    # ------------------------------
    # 1. Tendencias por área cognitiva
    # ------------------------------

    trend_texts = []
    area_metrics = []

    for area, group in df.groupby("cognitive_area"):
        group = group.sort_values("created_at")

        values = group["metric_value"].values

        if len(values) >= 2:
            # tendencia lineal simple
            x = np.arange(len(values))
            slope = np.polyfit(x, values, 1)[0]  # pendiente

            if slope > 0.5:
                trend = "mejorando"
            elif slope < -0.5:
                trend = "empeorando"
            else:
                trend = "estable"

            trend_texts.append(f"En el área de {area}, el rendimiento muestra una tendencia {trend}.")
        else:
            trend_texts.append(f"En el área de {area}, no hay suficientes datos para detectar tendencia.")

        # agregamos métricas por área
        area_metrics.append({
            "cognitive_area": area,
            "metric_key": "trend_slope",
            "metric_value": float(slope) if len(values) >= 2 else 0.0,
            "confidence": 0.85,
        })

    # ------------------------------
    # 2. Variabilidad (estabilidad cognitiva)
    # ------------------------------

    variability_texts = []
    variability_metrics = []

    for area, group in df.groupby("cognitive_area"):
        std = group["metric_value"].std()
        cv = std / group["metric_value"].mean() if group["metric_value"].mean() != 0 else 0

        if cv > 0.25:
            variability_texts.append(f"El área de {area} muestra alta variabilidad en el rendimiento.")
        else:
            variability_texts.append(f"El área de {area} muestra estabilidad en el rendimiento.")

        variability_metrics.append({
            "cognitive_area": area,
            "metric_key": "coefficient_variation",
            "metric_value": float(cv),
            "confidence": 0.85,
        })

    # ------------------------------
    # 3. Insight global textual
    # ------------------------------

    insight_text = (
        "Resumen cognitivo global basado en el historial del alumno:\n\n"
        + "\n".join(trend_texts)
        + "\n\n"
        + "\n".join(variability_texts)
    )

    # ------------------------------
    # 4. Métricas finales
    # ------------------------------

    final_metrics = area_metrics + variability_metrics

    return final_metrics, insight_text, 0.92
