import pandas as pd

def analyze_melodic_sequence(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)
    avg_notas = float(detail.mediaNotasCorrectas)
    directo = int(detail.directoAciertos)
    inverso = int(detail.inversoAciertos)
    diff_dir_inv = float(detail.diferenciaDirectoInverso)

    avg_errores_orden = df["erroresOrden"].mean() if "erroresOrden" in df else 0
    avg_longitud = df["longitud"].mean() if "longitud" in df else 0

    insight_parts = []

    insight_parts.append(
        f"En Melodic Sequence, el alumno completó {detail.totalAnswers} secuencias melódicas."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró una excelente memoria auditiva secuencial, con un {accuracy:.1f}% de aciertos."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando retención melódica funcional."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades para recordar secuencias musicales."
        )

    if avg_notas >= 4:
        insight_parts.append(
            f"El promedio de notas correctas por secuencia fue alto ({avg_notas:.1f})."
        )
    elif avg_notas >= 2:
        insight_parts.append(
            f"El promedio de notas correctas fue moderado ({avg_notas:.1f})."
        )
    else:
        insight_parts.append(
            f"El promedio de notas correctas fue bajo ({avg_notas:.1f})."
        )

    if avg_errores_orden >= 3:
        insight_parts.append(
            f"Los errores de orden fueron frecuentes ({avg_errores_orden:.1f} por secuencia), indicando dificultad en la secuenciación temporal."
        )
    elif avg_errores_orden >= 1:
        insight_parts.append(
            f"Los errores de orden fueron moderados ({avg_errores_orden:.1f})."
        )
    else:
        insight_parts.append(
            f"Los errores de orden fueron pocos ({avg_errores_orden:.1f})."
        )

    if diff_dir_inv >= 2:
        insight_parts.append(
            f"El rendimiento fue notablemente mejor en modo directo que en inverso (diferencia de {diff_dir_inv:.1f} aciertos)."
        )
    elif diff_dir_inv <= -2:
        insight_parts.append(
            f"El rendimiento fue mejor en modo inverso que en directo (diferencia de {diff_dir_inv:.1f} aciertos)."
        )
    else:
        insight_parts.append(
            f"El rendimiento entre directo e inverso fue equilibrado (diferencia de {diff_dir_inv:.1f})."
        )

    insight_parts.append(
        f"La longitud promedio de las secuencias fue de {avg_longitud:.1f} notas."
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
            "cognitive_area": "auditory_memory",
            "metric_key": "avg_correct_notes",
            "metric_value": avg_notas,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "sequencing",
            "metric_key": "avg_order_errors",
            "metric_value": avg_errores_orden,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "auditory_memory",
            "metric_key": "direct_hits",
            "metric_value": directo,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "auditory_memory",
            "metric_key": "inverse_hits",
            "metric_value": inverso,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "auditory_memory",
            "metric_key": "direct_inverse_difference",
            "metric_value": diff_dir_inv,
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
