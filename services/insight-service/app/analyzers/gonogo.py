import pandas as pd

def analyze_gonogo(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([r.dict() for r in detail.detailedResults])

    accuracy = float(detail.accuracy)
    commission = int(detail.commissionErrors)
    omission = int(detail.omissionErrors)
    avg_rt = float(detail.averageResponseTime or 0)
    go_acc = float(detail.goAccuracy)
    nogo_acc = float(detail.nogoAccuracy)
    variability = float(detail.responseVariability)
    impulsivity = detail.impulsivityIndex

    insight_parts = []

    insight_parts.append(
        f"En Go/No-Go, el alumno completó {detail.totalTrials} ensayos de control inhibitorio."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró un rendimiento general sólido, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando control inhibitorio funcional pero variable."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades en la inhibición de respuestas."
        )

    if commission >= 15:
        insight_parts.append(
            f"Los errores de comisión fueron elevados ({commission}), indicando impulsividad o dificultad para frenar respuestas automáticas."
        )
    elif commission >= 6:
        insight_parts.append(
            f"Los errores de comisión fueron moderados ({commission})."
        )
    else:
        insight_parts.append(
            f"Los errores de comisión fueron bajos ({commission}), mostrando buen control inhibitorio."
        )

    if omission >= 15:
        insight_parts.append(
            f"Las omisiones fueron elevadas ({omission}), reflejando lapsos de atención sostenida."
        )
    elif omission >= 6:
        insight_parts.append(
            f"Las omisiones fueron moderadas ({omission})."
        )
    else:
        insight_parts.append(
            f"Las omisiones fueron bajas ({omission}), indicando buena consistencia atencional."
        )

    if go_acc < nogo_acc - 20:
        insight_parts.append(
            f"El alumno tuvo más dificultades respondiendo a estímulos GO ({go_acc:.1f}%) que inhibiendo en NOGO ({nogo_acc:.1f}%)."
        )
    elif nogo_acc < go_acc - 20:
        insight_parts.append(
            f"El rendimiento en NOGO ({nogo_acc:.1f}%) fue inferior al de GO ({go_acc:.1f}%), indicando dificultades en la inhibición."
        )
    else:
        insight_parts.append(
            f"El rendimiento fue equilibrado entre GO ({go_acc:.1f}%) y NOGO ({nogo_acc:.1f}%)."
        )

    if impulsivity == "high":
        insight_parts.append(
            "El índice de impulsividad fue elevado, sugiriendo tendencia a responder antes de procesar el estímulo."
        )
    else:
        insight_parts.append(
            "El índice de impulsividad se mantuvo dentro de parámetros normales."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms."
    )

    insight_parts.append(
        f"La variabilidad temporal fue de {variability:.1f}, indicando "
        f"{'estabilidad' if variability < 150 else 'fluctuaciones' if variability < 300 else 'inestabilidad'} en la atención."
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
            "cognitive_area": "inhibition",
            "metric_key": "commission_errors",
            "metric_value": commission,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "sustained_attention",
            "metric_key": "omission_errors",
            "metric_value": omission,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "attention",
            "metric_key": "go_accuracy",
            "metric_value": go_acc,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "inhibition",
            "metric_key": "nogo_accuracy",
            "metric_value": nogo_acc,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "attention_stability",
            "metric_key": "response_variability",
            "metric_value": variability,
            "confidence": 0.85,
        },
    ]

    return metrics, insight_text, 0.9
