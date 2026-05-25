import pandas as pd

def analyze_rhythm_memory(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)

    avg_precision = df["precision"].mean() if "precision" in df else 0
    avg_desfase = (
        df["desfases"].apply(lambda x: sum(abs(d) for d in x) / len(x) if x else 0).mean()
        if "desfases" in df else 0
    )
    avg_latencia = df["latenciaInicio"].mean() if "latenciaInicio" in df else 0
    avg_errores = df["erroresRitmo"].mean() if "erroresRitmo" in df else 0

    insight_parts = []

    insight_parts.append(
        f"En Rhythm Memory, el alumno completó {detail.totalAnswers} rondas de reproducción rítmica."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró una excelente memoria rítmica, con un {accuracy:.1f}% de precisión global."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando retención rítmica funcional."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades para recordar o reproducir patrones rítmicos."
        )

    if avg_precision >= 80:
        insight_parts.append(
            f"La precisión de golpes fue alta ({avg_precision:.1f}%), mostrando buena coordinación temporal."
        )
    elif avg_precision >= 60:
        insight_parts.append(
            f"La precisión de golpes fue moderada ({avg_precision:.1f}%)."
        )
    else:
        insight_parts.append(
            f"La precisión de golpes fue baja ({avg_precision:.1f}%), indicando desajustes frecuentes."
        )

    if avg_desfase >= 200:
        insight_parts.append(
            f"El desfase promedio fue elevado ({avg_desfase:.0f} ms), indicando dificultades para sincronizar con el patrón."
        )
    elif avg_desfase >= 80:
        insight_parts.append(
            f"El desfase promedio fue moderado ({avg_desfase:.0f} ms)."
        )
    else:
        insight_parts.append(
            f"El desfase promedio fue bajo ({avg_desfase:.0f} ms), mostrando buena sincronización temporal."
        )

    if avg_errores >= 5:
        insight_parts.append(
            f"Los errores rítmicos fueron frecuentes ({avg_errores:.1f} por ronda)."
        )
    elif avg_errores >= 2:
        insight_parts.append(
            f"Los errores rítmicos fueron moderados ({avg_errores:.1f})."
        )
    else:
        insight_parts.append(
            f"Los errores rítmicos fueron pocos ({avg_errores:.1f})."
        )

    insight_parts.append(
        f"La latencia de inicio promedio fue de {avg_latencia:.0f} ms."
    )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms."
    )

    insight_text = " ".join(insight_parts)

    metrics = [
        {
            "cognitive_area": "auditory_memory",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "temporal_processing",
            "metric_key": "avg_precision",
            "metric_value": avg_precision,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "temporal_processing",
            "metric_key": "avg_desfase_ms",
            "metric_value": avg_desfase,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "motor_timing",
            "metric_key": "avg_start_latency_ms",
            "metric_value": avg_latencia,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "auditory_processing",
            "metric_key": "avg_rhythm_errors",
            "metric_value": avg_errores,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
    ]

    return metrics, insight_text, 0.9
