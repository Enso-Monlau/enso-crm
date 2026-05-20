import pandas as pd

def analyze_visual_memory(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime)
    spatial_errors = int(detail.spatialErrors)
    max_capacity = int(detail.maxCapacity)
    stability = float(detail.stabilityScore)

    seq_accuracy = (
        df.groupby("symbolCount")["correct"]
          .mean()
          .mul(100)
          .to_dict()
    )

    metrics: list[dict] = [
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
        {
            "cognitive_area": "visual_memory",
            "metric_key": "sequence_accuracy_by_length",
            "metric_value": seq_accuracy,
            "confidence": 0.85,
        },
    ]

    insight_text = (
        f"En Visual Memory, el alumno obtuvo una precisión general de {accuracy:.1f}%. "
        f"La capacidad máxima alcanzada fue de {max_capacity} elementos, "
        f"indicador clave de memoria visual a corto plazo. "
        f"Se registraron {spatial_errors} errores espaciales. "
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms. "
        f"El índice de estabilidad fue de {stability:.1f}, "
        "lo que refleja la consistencia del rendimiento a lo largo de las rondas. "
        f"La precisión por tamaño de secuencia fue: {seq_accuracy}. "
        "Estos resultados aportan información sobre memoria visual, precisión espacial y estabilidad atencional."
    )

    return metrics, insight_text, 0.9
