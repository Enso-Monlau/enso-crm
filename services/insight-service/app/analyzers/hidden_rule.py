import pandas as pd

def analyze_hiddenrule(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)
    perseverative = int(detail.perseverativeErrors)
    rule_changes = int(detail.ruleChanges)

    insight_parts = []

    insight_parts.append(
        f"En Hidden Rule, el alumno completó {detail.totalTrials} ensayos de deducción de reglas ocultas."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró una buena capacidad de inferencia, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando razonamiento funcional pero con inconsistencias."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades para identificar o adaptar reglas."
        )

    if perseverative >= 10:
        insight_parts.append(
            f"Los errores perseverativos fueron elevados ({perseverative}), indicando dificultad para abandonar reglas previas."
        )
    elif perseverative >= 4:
        insight_parts.append(
            f"Los errores perseverativos fueron moderados ({perseverative})."
        )
    else:
        insight_parts.append(
            f"Los errores perseverativos fueron bajos ({perseverative}), mostrando buena flexibilidad cognitiva."
        )

    if rule_changes >= 5:
        insight_parts.append(
            f"El número de cambios de regla fue alto ({rule_changes}), reflejando una tarea con alta demanda de adaptación."
        )
    elif rule_changes >= 2:
        insight_parts.append(
            f"Hubo varios cambios de regla ({rule_changes}), consistentes con una tarea de complejidad media."
        )
    else:
        insight_parts.append(
            f"Hubo pocos cambios de regla ({rule_changes}), indicando una estructura estable de la tarea."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms."
    )

    insight_text = " ".join(insight_parts)

    metrics = [
        {
            "cognitive_area": "logical_reasoning",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "cognitive_flexibility",
            "metric_key": "perseverative_errors",
            "metric_value": perseverative,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "cognitive_flexibility",
            "metric_key": "rule_changes",
            "metric_value": rule_changes,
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
