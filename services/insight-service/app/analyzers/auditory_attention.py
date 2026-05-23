import pandas as pd

def analyze_auditory_attention(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)
    omisiones = int(detail.omisiones)
    comisiones = int(detail.comisiones)
    errores_ruido = int(detail.erroresConRuido)
    errores_sin_ruido = int(detail.erroresSinRuido)

    try:
        ruido_stats = (
            df.groupby("conRuido")["correcto"]
              .mean()
              .mul(100)
              .round(1)
              .rename({True: "con_ruido", False: "sin_ruido"})
              .to_dict()
        )
    except Exception:
        ruido_stats = {}

    noise_accuracy_avg = (
        sum(ruido_stats.values()) / len(ruido_stats)
        if ruido_stats else 0
    )

    con_ruido = ruido_stats.get("con_ruido", 0)
    sin_ruido = ruido_stats.get("sin_ruido", 0)

    insight_parts = []

    insight_parts.append(
        f"En Auditory Attention, el alumno completó {detail.totalAnswers} ensayos auditivos."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró una atención auditiva sólida, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando atención funcional pero con fluctuaciones."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades para mantener el foco auditivo."
        )

    if omisiones >= 20:
        insight_parts.append(
            f"Las omisiones fueron elevadas ({omisiones}), lo que indica lapsos de atención frecuentes."
        )
    elif omisiones >= 8:
        insight_parts.append(
            f"Las omisiones fueron moderadas ({omisiones}), reflejando desconexiones puntuales."
        )
    else:
        insight_parts.append(
            f"Las omisiones fueron bajas ({omisiones}), señal de buena captación auditiva."
        )

    if comisiones >= 15:
        insight_parts.append(
            f"Los errores de comisión fueron altos ({comisiones}), sugiriendo impulsividad o dificultad para discriminar estímulos."
        )
    elif comisiones >= 6:
        insight_parts.append(
            f"Los errores de comisión fueron moderados ({comisiones}), indicando cierta impulsividad."
        )
    else:
        insight_parts.append(
            f"Los errores de comisión fueron bajos ({comisiones}), mostrando buen control inhibitorio auditivo."
        )

    if con_ruido < sin_ruido - 20:
        insight_parts.append(
            f"El rendimiento cayó notablemente con ruido ({con_ruido:.1f}% vs {sin_ruido:.1f}%), indicando baja resistencia a la interferencia auditiva."
        )
    elif con_ruido < sin_ruido - 5:
        insight_parts.append(
            f"El ruido afectó moderadamente el rendimiento ({con_ruido:.1f}% con ruido)."
        )
    else:
        insight_parts.append(
            f"Mantuvo un rendimiento estable incluso con ruido ({con_ruido:.1f}%), mostrando buena selectividad auditiva."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms, indicando una velocidad de procesamiento "
        f"{'rápida' if avg_rt < 700 else 'moderada' if avg_rt < 1200 else 'lenta'}."
    )

    if errores_ruido > errores_sin_ruido:
        insight_parts.append(
            f"Se observaron más errores en condiciones con ruido ({errores_ruido}) que sin ruido ({errores_sin_ruido}), reforzando la sensibilidad a la interferencia."
        )
    elif errores_ruido < errores_sin_ruido:
        insight_parts.append(
            f"Hubo menos errores con ruido ({errores_ruido}) que sin ruido ({errores_sin_ruido}), lo que podría indicar mayor activación bajo demanda."
        )

    insight_text = " ".join(insight_parts)

    metrics: list[dict] = [
        {
            "cognitive_area": "auditory_attention",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "auditory_attention",
            "metric_key": "omissions",
            "metric_value": omisiones,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "auditory_attention",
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
            "cognitive_area": "auditory_attention",
            "metric_key": "noise_accuracy_avg",
            "metric_value": noise_accuracy_avg,
            "confidence": 0.85,
        },
    ]

    return metrics, insight_text, 0.9
