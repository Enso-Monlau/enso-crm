import pandas as pd

def analyze_stopsignal(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    go_acc = float(detail.goAccuracy)
    inhibition_rate = float(detail.inhibitionRate)
    failed_stops = float(detail.failedStops)
    omissions = float(detail.omissions)
    mean_go_rt = float(detail.meanGoRT or 0)
    final_ssd = float(detail.finalSSD)
    ssrt = float(detail.ssrt)
    impulsivity = detail.impulsivityIndex

    insight_parts = []

    insight_parts.append(
        f"En Stop Signal, el alumno completó {detail.totalTrials} ensayos, "
        f"con {detail.goTrials} 'go' y {detail.stopTrials} 'stop'."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró un rendimiento general sólido, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"El rendimiento global fue moderado ({accuracy:.1f}%), con control inhibitorio funcional pero variable."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), indicando dificultades en la inhibición de respuestas."
        )

    if go_acc >= 85:
        insight_parts.append(
            f"En los ensayos 'go', respondió de forma consistente (precisión del {go_acc:.1f}%)."
        )
    elif go_acc >= 60:
        insight_parts.append(
            f"El rendimiento en 'go' fue moderado ({go_acc:.1f}%)."
        )
    else:
        insight_parts.append(
            f"El rendimiento en 'go' fue bajo ({go_acc:.1f}%), sugiriendo dificultades en la ejecución rápida y precisa."
        )

    if inhibition_rate >= 70:
        insight_parts.append(
            f"La tasa de inhibición fue alta ({inhibition_rate:.1f}%), reflejando buen control inhibitorio."
        )
    elif inhibition_rate >= 40:
        insight_parts.append(
            f"La inhibición fue moderada ({inhibition_rate:.1f}%)."
        )
    else:
        insight_parts.append(
            f"La inhibición fue baja ({inhibition_rate:.1f}%), indicando dificultad para frenar respuestas automáticas."
        )

    if impulsivity == "high":
        insight_parts.append(
            "El índice de impulsividad fue elevado, sugiriendo tendencia a responder antes de procesar el estímulo."
        )
    else:
        insight_parts.append(
            "El índice de impulsividad se mantuvo dentro de parámetros normales."
        )

    if ssrt < 200:
        insight_parts.append(
            f"El SSRT fue bajo ({ssrt:.0f} ms), indicando inhibición rápida."
        )
    elif ssrt < 300:
        insight_parts.append(
            f"El SSRT fue moderado ({ssrt:.0f} ms)."
        )
    else:
        insight_parts.append(
            f"El SSRT fue alto ({ssrt:.0f} ms), sugiriendo lentitud para detener respuestas."
        )

    insight_parts.append(
        f"El tiempo de respuesta en 'go' fue de {mean_go_rt:.0f} ms, "
        f"indicando velocidad {'rápida' if mean_go_rt < 600 else 'moderada' if mean_go_rt < 900 else 'lenta'}."
    )

    if failed_stops > 0:
        insight_parts.append(
            f"Fallos de detención: {failed_stops:.0f}."
        )
    if omissions > 0:
        insight_parts.append(
            f"Omisiones: {omissions:.0f}."
        )

    if not insight_parts:
        insight_parts.append("Se completó la tarea Stop Signal sin incidencias destacables.")

    insight_text = " ".join(insight_parts)

    metrics = [
        {"cognitive_area": "inhibition", "metric_key": "accuracy", "metric_value": accuracy, "confidence": 0.9},
        {"cognitive_area": "inhibition", "metric_key": "go_accuracy", "metric_value": go_acc, "confidence": 0.9},
        {"cognitive_area": "inhibition", "metric_key": "inhibition_rate", "metric_value": inhibition_rate, "confidence": 0.9},
        {"cognitive_area": "inhibition", "metric_key": "ssrt", "metric_value": ssrt, "confidence": 0.9},
        {"cognitive_area": "processing_speed", "metric_key": "mean_go_rt", "metric_value": mean_go_rt, "confidence": 0.85},
        {"cognitive_area": "inhibition", "metric_key": "final_ssd", "metric_value": final_ssd, "confidence": 0.85},
        {"cognitive_area": "inhibition", "metric_key": "failed_stops", "metric_value": failed_stops, "confidence": 0.85},
        {"cognitive_area": "attention", "metric_key": "omissions", "metric_value": omissions, "confidence": 0.85},
    ]

    return metrics, insight_text, 0.9
