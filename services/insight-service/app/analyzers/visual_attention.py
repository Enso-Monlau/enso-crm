import pandas as pd

def analyze_visual_attention(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)
    omisiones = int(detail.omisiones)
    comisiones = int(detail.comisiones)
    fatiga = float(detail.fatigaAtencional)

    try:
        tipo_stats = (
            df.groupby("isTarget")["correcto"]
              .mean()
              .mul(100)
              .round(1)
              .rename({True: "objetivo", False: "no_objetivo"})
              .to_dict()
        )
    except Exception:
        tipo_stats = {}

    tipo_accuracy_avg = (
        sum(tipo_stats.values()) / len(tipo_stats)
        if tipo_stats else 0
    )

    acc_objetivo = tipo_stats.get("objetivo", 0)
    acc_no_objetivo = tipo_stats.get("no_objetivo", 0)

    insight_parts = []

    insight_parts.append(
        f"En Visual Attention, el alumno completó {detail.totalAnswers} ensayos visuales."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró una atención visual sólida, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando atención funcional pero con fluctuaciones."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades para mantener el foco visual."
        )

    if omisiones >= 20:
        insight_parts.append(
            f"Las omisiones fueron elevadas ({omisiones}), lo que indica lapsos de atención visual frecuentes."
        )
    elif omisiones >= 8:
        insight_parts.append(
            f"Las omisiones fueron moderadas ({omisiones}), reflejando desconexiones puntuales."
        )
    else:
        insight_parts.append(
            f"Las omisiones fueron bajas ({omisiones}), señal de buena captación visual."
        )

    if comisiones >= 15:
        insight_parts.append(
            f"Los errores de comisión fueron altos ({comisiones}), sugiriendo impulsividad o dificultad para discriminar estímulos visuales."
        )
    elif comisiones >= 6:
        insight_parts.append(
            f"Los errores de comisión fueron moderados ({comisiones}), indicando cierta impulsividad."
        )
    else:
        insight_parts.append(
            f"Los errores de comisión fueron bajos ({comisiones}), mostrando buen control inhibitorio visual."
        )

    if acc_objetivo < acc_no_objetivo - 20:
        insight_parts.append(
            f"El alumno tuvo más dificultades detectando estímulos objetivo ({acc_objetivo:.1f}%) que ignorando distractores ({acc_no_objetivo:.1f}%)."
        )
    elif acc_no_objetivo < acc_objetivo - 20:
        insight_parts.append(
            f"Mostró mejor rendimiento en estímulos objetivo ({acc_objetivo:.1f}%) que en distractores ({acc_no_objetivo:.1f}%), lo que podría indicar sobreselección."
        )
    else:
        insight_parts.append(
            f"El rendimiento fue equilibrado entre estímulos objetivo ({acc_objetivo:.1f}%) y distractores ({acc_no_objetivo:.1f}%)."
        )

    if fatiga >= 0.6:
        insight_parts.append(
            f"Se observó una fatiga atencional marcada (índice {fatiga:.2f}), con deterioro progresivo del rendimiento."
        )
    elif fatiga >= 0.3:
        insight_parts.append(
            f"La fatiga atencional fue moderada (índice {fatiga:.2f}), afectando parcialmente la consistencia."
        )
    else:
        insight_parts.append(
            f"La fatiga atencional fue baja (índice {fatiga:.2f}), manteniendo un rendimiento estable a lo largo de la tarea."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms, indicando una velocidad de procesamiento "
        f"{'rápida' if avg_rt < 700 else 'moderada' if avg_rt < 1200 else 'lenta'}."
    )

    insight_text = " ".join(insight_parts)

    metrics: list[dict] = [
        {
            "cognitive_area": "visual_attention",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "visual_attention",
            "metric_key": "omissions",
            "metric_value": omisiones,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "visual_attention",
            "metric_key": "commissions",
            "metric_value": comisiones,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "visual_attention",
            "metric_key": "stimulus_accuracy_avg",
            "metric_value": tipo_accuracy_avg,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "visual_attention",
            "metric_key": "fatigue_index",
            "metric_value": fatiga,
            "confidence": 0.85,
        },
    ]

    return metrics, insight_text, 0.9
