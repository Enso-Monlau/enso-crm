import pandas as pd

def analyze_logical_sequences(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)
    simple_errors = int(detail.simpleRuleErrors)
    double_errors = int(detail.doubleRuleErrors)
    avg_attempts = float(detail.averageAttemptsPerRound)
    abandon = int(detail.abandonCount)

    insight_parts = []

    insight_parts.append(
        f"En Logical Sequences, el alumno completó {detail.totalAnswers} ensayos de razonamiento lógico."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró un razonamiento lógico sólido, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando razonamiento funcional pero con inconsistencias."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades en la identificación de patrones lógicos."
        )

    if simple_errors >= 10:
        insight_parts.append(
            f"Los errores en reglas simples fueron elevados ({simple_errors}), indicando dificultades en patrones básicos."
        )
    elif simple_errors >= 4:
        insight_parts.append(
            f"Los errores en reglas simples fueron moderados ({simple_errors})."
        )
    else:
        insight_parts.append(
            f"Los errores en reglas simples fueron bajos ({simple_errors})."
        )

    if double_errors >= 10:
        insight_parts.append(
            f"Los errores en reglas dobles fueron altos ({double_errors}), reflejando dificultades en integrar múltiples condiciones."
        )
    elif double_errors >= 4:
        insight_parts.append(
            f"Los errores en reglas dobles fueron moderados ({double_errors})."
        )
    else:
        insight_parts.append(
            f"Los errores en reglas dobles fueron bajos ({double_errors})."
        )

    if avg_attempts >= 3:
        insight_parts.append(
            f"El promedio de intentos por ronda fue alto ({avg_attempts:.1f}), indicando exploración o incertidumbre estratégica."
        )
    elif avg_attempts >= 1.5:
        insight_parts.append(
            f"El promedio de intentos por ronda fue moderado ({avg_attempts:.1f})."
        )
    else:
        insight_parts.append(
            f"El alumno resolvió la mayoría de rondas con pocos intentos ({avg_attempts:.1f})."
        )

    if abandon >= 5:
        insight_parts.append(
            f"Hubo un número elevado de abandonos ({abandon}), lo que sugiere frustración o bloqueo cognitivo."
        )
    elif abandon > 0:
        insight_parts.append(
            f"Se registraron algunos abandonos ({abandon}), consistentes con dificultad puntual."
        )
    else:
        insight_parts.append(
            "No hubo abandonos, indicando persistencia y regulación emocional adecuada."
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
            "cognitive_area": "logical_reasoning",
            "metric_key": "simple_rule_errors",
            "metric_value": simple_errors,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "logical_reasoning",
            "metric_key": "double_rule_errors",
            "metric_value": double_errors,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "avg_attempts_per_round",
            "metric_value": avg_attempts,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "abandon_count",
            "metric_value": abandon,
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
