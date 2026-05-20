import pandas as pd
import math
from typing import List, Dict, Tuple, Any


def safe_float(x):
    """
    Convierte valores NaN, None o infinitos en 0.0.
    Garantiza que metric_value siempre sea JSON-safe.
    """
    try:
        if x is None or math.isnan(x) or math.isinf(x):
            return 0.0
        return float(x)
    except:
        return 0.0


def analyze_visual_memory(detail) -> Tuple[List[Dict[str, Any]], str, float]:
    # Convertir detailedResults a DataFrame
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    # Valores principales (convertidos a tipos nativos)
    accuracy = safe_float(detail.accuracy)
    avg_rt = safe_float(detail.averageResponseTime)
    spatial_errors = int(detail.spatialErrors)
    max_capacity = int(detail.maxCapacity)
    stability = safe_float(detail.stabilityScore)

    # Precisión por longitud de secuencia (convertida a floats nativos)
    seq_accuracy_raw = (
        df.groupby("symbolCount")["correct"]
          .mean()
          .mul(100)
          .to_dict()
    )

    # Normalizar dict → claves int, valores float
    seq_accuracy = {int(k): safe_float(v) for k, v in seq_accuracy_raw.items()}

    # Métricas base
    metrics: List[Dict[str, Any]] = [
        {
            "cognitive_area": "visual_memory",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "visual_memory",
            "metric_key": "max_capacity",
            "metric_value": max_capacity,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "visuospatial",
            "metric_key": "spatial_errors",
            "metric_value": spatial_errors,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "attention_stability",
            "metric_key": "stability_score",
            "metric_value": stability,
            "confidence": 0.85,
        },
    ]

    # Agregar precisión por longitud de secuencia como métricas individuales
    for length, acc in seq_accuracy.items():
        metrics.append({
            "cognitive_area": "visual_memory",
            "metric_key": f"sequence_accuracy_len_{length}",
            "metric_value": acc,
            "confidence": 0.85,
        })

    # Insight textual
    insight_text = (
        f"En Visual Memory, el alumno obtuvo una precisión general de {accuracy:.1f}%. "
        f"La capacidad máxima alcanzada fue de {max_capacity} elementos, "
        f"indicador clave de memoria visual a corto plazo. "
        f"Se registraron {spatial_errors} errores espaciales. "
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms. "
        f"El índice de estabilidad fue de {stability:.1f}. "
        f"La precisión por tamaño de secuencia fue: {seq_accuracy}. "
        "Estos resultados aportan información sobre memoria visual, precisión espacial y estabilidad atencional."
    )

    return metrics, insight_text, 0.9
