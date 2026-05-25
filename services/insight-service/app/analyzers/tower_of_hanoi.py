import pandas as pd

def analyze_tower_of_hanoi(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([m.dict() for m in detail.detailedResults]) if detail.detailedResults else pd.DataFrame()

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)
    extra_moves = int(detail.extraMoves)
    retries = int(detail.retries)
    min_moves = int(detail.minMoves)
    efficiency = float(detail.efficiency)
    strategy = detail.strategy
    completed = bool(detail.completed)

    insight_parts = []

    insight_parts.append(
        f"En Tower of Hanoi, el alumno realizó {detail.totalAnswers} movimientos para resolver la tarea."
    )

    if completed:
        insight_parts.append(
            f"Completó correctamente el desafío, con una precisión del {accuracy:.1f}%."
        )
    else:
        insight_parts.append(
            f"No logró completar la tarea, con una precisión del {accuracy:.1f}%."
        )

    if extra_moves >= min_moves * 2:
        insight_parts.append(
            f"El número de movimientos extra fue elevado ({extra_moves}), indicando dificultades en la planificación."
        )
    elif extra_moves > 0:
        insight_parts.append(
            f"Realizó algunos movimientos adicionales ({extra_moves}), reflejando ajustes durante la ejecución."
        )
    else:
        insight_parts.append(
            "No realizó movimientos extra, mostrando una planificación óptima."
        )

    if retries >= 3:
        insight_parts.append(
            f"Los reintentos fueron frecuentes ({retries}), lo que sugiere exploración o incertidumbre en la estrategia."
        )
    elif retries > 0:
        insight_parts.append(
            f"Hubo algunos reintentos ({retries}), consistentes con ajustes estratégicos."
        )
    else:
        insight_parts.append(
            "No hubo reintentos, indicando ejecución estable."
        )

    if efficiency >= 80:
        insight_parts.append(
            f"La eficiencia fue alta ({efficiency:.1f}%), mostrando buena planificación y control ejecutivo."
        )
    elif efficiency >= 50:
        insight_parts.append(
            f"La eficiencia fue moderada ({efficiency:.1f}%)."
        )
    else:
        insight_parts.append(
            f"La eficiencia fue baja ({efficiency:.1f}%), indicando dificultades en la anticipación de pasos."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio por movimiento fue de {avg_rt:.0f} ms."
    )

    insight_parts.append(
        f"La estrategia utilizada fue: {strategy}."
    )

    insight_text = " ".join(insight_parts)

    metrics = [
        {
            "cognitive_area": "executive_function",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "efficiency",
            "metric_value": efficiency,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "planning",
            "metric_key": "extra_moves",
            "metric_value": extra_moves,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "planning",
            "metric_key": "retries",
            "metric_value": retries,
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
