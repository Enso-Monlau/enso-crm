import pandas as pd

def analyze_ubongo(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([r.dict() for r in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)
    total_rot = int(detail.totalRotations)
    total_attempts = int(detail.totalAttempts)

    solved_rate = (
        df["solved"].mean() * 100
        if "solved" in df else 0
    )

    avg_rotations = (
        df["rotations"].mean()
        if "rotations" in df else 0
    )

    avg_attempts = (
        df["attempts"].mean()
        if "attempts" in df else 0
    )

    insight_parts = []

    insight_parts.append(
        f"En Ubongo, el alumno completó {detail.totalAnswers} rompecabezas espaciales."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró una excelente capacidad visuoespacial, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando habilidades espaciales funcionales."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades en la organización espacial."
        )

    if solved_rate >= 80:
        insight_parts.append(
            f"El porcentaje de rompecabezas resueltos fue alto ({solved_rate:.1f}%)."
        )
    elif solved_rate >= 50:
        insight_parts.append(
            f"El porcentaje de rompecabezas resueltos fue moderado ({solved_rate:.1f}%)."
        )
    else:
        insight_parts.append(
            f"El porcentaje de rompecabezas resueltos fue bajo ({solved_rate:.1f}%)."
        )

    if avg_rotations >= 10:
        insight_parts.append(
            f"El número promedio de rotaciones fue elevado ({avg_rotations:.1f}), indicando exploración intensiva."
        )
    elif avg_rotations >= 5:
        insight_parts.append(
            f"El número promedio de rotaciones fue moderado ({avg_rotations:.1f})."
        )
    else:
        insight_parts.append(
            f"El número promedio de rotaciones fue bajo ({avg_rotations:.1f}), mostrando buena anticipación espacial."
        )

    if avg_attempts >= 4:
        insight_parts.append(
            f"El promedio de intentos por ronda fue alto ({avg_attempts:.1f}), reflejando dificultad para encontrar la solución óptima."
        )
    elif avg_attempts >= 2:
        insight_parts.append(
            f"El promedio de intentos fue moderado ({avg_attempts:.1f})."
        )
    else:
        insight_parts.append(
            f"El alumno resolvió la mayoría de rondas con pocos intentos ({avg_attempts:.1f})."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms."
    )

    insight_text = " ".join(insight_parts)

    metrics = [
        {
            "cognitive_area": "visuospatial",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "visuospatial",
            "metric_key": "solved_rate",
            "metric_value": solved_rate,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "visuospatial",
            "metric_key": "avg_rotations",
            "metric_value": avg_rotations,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "problem_solving",
            "metric_key": "avg_attempts",
            "metric_value": avg_attempts,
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
