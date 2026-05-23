import pandas as pd

def analyze_color_discrimination(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy) * 100
    avg_rt = float(detail.averageResponseTime or 0)

    errors_by_family = detail.errorsByFamily or {}
    total_errors = sum(errors_by_family.values()) if errors_by_family else 0

    family_error_rates = {
        family: (count / detail.totalAnswers) * 100
        for family, count in errors_by_family.items()
    }

    insight_parts = []

    insight_parts.append(
        f"En Color Discrimination, el alumno completó {detail.totalAnswers} ensayos de discriminación cromática."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró una excelente precisión perceptiva, con un {accuracy:.1f}% de aciertos."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando discriminación cromática funcional."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades para diferenciar tonos similares."
        )

    if total_errors >= 15:
        insight_parts.append(
            f"El número total de errores fue elevado ({total_errors}), indicando confusión perceptiva frecuente."
        )
    elif total_errors >= 5:
        insight_parts.append(
            f"El número de errores fue moderado ({total_errors})."
        )
    else:
        insight_parts.append(
            f"Los errores fueron pocos ({total_errors}), mostrando buena discriminación visual."
        )

    if family_error_rates:
        worst_family = max(family_error_rates, key=family_error_rates.get)
        worst_rate = family_error_rates[worst_family]
        insight_parts.append(
            f"La mayor dificultad se observó en la familia cromática '{worst_family}' ({worst_rate:.1f}% de errores)."
        )
    else:
        insight_parts.append(
            "No se registraron errores por familia cromática."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms."
    )

    insight_text = " ".join(insight_parts)

    metrics = [
        {
            "cognitive_area": "visual_perception",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "visual_perception",
            "metric_key": "total_errors",
            "metric_value": total_errors,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
    ]

    for family, rate in family_error_rates.items():
        metrics.append({
            "cognitive_area": "visual_perception",
            "metric_key": f"errors_family_{family}",
            "metric_value": rate,
            "confidence": 0.85,
        })

    return metrics, insight_text, 0.9
