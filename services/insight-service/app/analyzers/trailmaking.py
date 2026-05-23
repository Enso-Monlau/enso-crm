import pandas as pd

def analyze_trailmaking(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)
    cognitive_switch = float(detail.cognitiveSwitch)

    basic_df = df[df["mode"] == "basic"]
    advanced_df = df[df["mode"] == "advanced"]

    basic_acc = (
        basic_df["correct"].mean() * 100
        if len(basic_df) > 0 else 0
    )
    advanced_acc = (
        advanced_df["correct"].mean() * 100
        if len(advanced_df) > 0 else 0
    )

    insight_parts = []

    insight_parts.append(
        f"En Trail Making, el alumno completó {detail.totalAnswers} ensayos de secuenciación y cambio atencional."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró un rendimiento sólido, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando atención funcional pero con fluctuaciones."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades en la secuenciación o el seguimiento de reglas."
        )

    if basic_acc < advanced_acc - 20:
        insight_parts.append(
            f"El rendimiento en modo básico ({basic_acc:.1f}%) fue notablemente inferior al avanzado ({advanced_acc:.1f}%), lo que podría indicar problemas en la automatización de patrones simples."
        )
    elif advanced_acc < basic_acc - 20:
        insight_parts.append(
            f"El rendimiento en modo avanzado ({advanced_acc:.1f}%) fue inferior al básico ({basic_acc:.1f}%), reflejando dificultades en el cambio cognitivo."
        )
    else:
        insight_parts.append(
            f"El rendimiento fue equilibrado entre modo básico ({basic_acc:.1f}%) y avanzado ({advanced_acc:.1f}%)."
        )

    if cognitive_switch >= 0.6:
        insight_parts.append(
            f"El índice de cambio cognitivo fue elevado ({cognitive_switch:.2f}), indicando buena flexibilidad mental."
        )
    elif cognitive_switch >= 0.3:
        insight_parts.append(
            f"El cambio cognitivo fue moderado ({cognitive_switch:.2f})."
        )
    else:
        insight_parts.append(
            f"El cambio cognitivo fue bajo ({cognitive_switch:.2f}), sugiriendo dificultades en alternar entre reglas."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms."
    )

    insight_text = " ".join(insight_parts)

    metrics = [
        {
            "cognitive_area": "attention",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "attention",
            "metric_key": "basic_mode_accuracy",
            "metric_value": basic_acc,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "attention",
            "metric_key": "advanced_mode_accuracy",
            "metric_value": advanced_acc,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "cognitive_switch_index",
            "metric_value": cognitive_switch,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
    ]

    return metrics, insight_text, 0.9
