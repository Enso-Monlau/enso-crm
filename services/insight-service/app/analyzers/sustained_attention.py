import pandas as pd

def analyze_sustained_attention(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])
    blocks = pd.DataFrame([b.dict() for b in detail.blockStats])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)
    omission_rate = float(detail.omissionRate)
    commission_rate = float(detail.commissionRate)
    variability = float(detail.responseVariability)

    try:
        # Un bloque sin respuestas (hits + omisiones + comisiones = 0) daría 0/0 = NaN
        # en pandas sin lanzar excepción; se excluye del cálculo.
        block_accuracy = (
            blocks.assign(total=lambda x: x["hits"] + x["omissions"] + x["commissions"])
                  .loc[lambda x: x["total"] > 0]
                  .assign(acc=lambda x: (x["hits"] / x["total"]) * 100)
                  [["block", "acc"]]
                  .set_index("block")["acc"]
                  .round(1)
                  .to_dict()
        )
    except Exception:
        block_accuracy = {}

    block_accuracy_avg = (
        sum(block_accuracy.values()) / len(block_accuracy)
        if block_accuracy else 0
    )

    insight_parts = []

    if accuracy >= 80:
        insight_parts.append(
            f"El alumno mostró una atención sostenida sólida, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando atención funcional pero con fluctuaciones."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades para mantener el foco durante periodos prolongados."
        )

    if omission_rate >= 30:
        insight_parts.append(
            f"Las omisiones fueron elevadas ({omission_rate:.1f}%), lo que indica lapsos de atención frecuentes."
        )
    elif omission_rate >= 15:
        insight_parts.append(
            f"Las omisiones fueron moderadas ({omission_rate:.1f}%), reflejando desconexiones puntuales."
        )
    else:
        insight_parts.append(
            f"Las omisiones fueron bajas ({omission_rate:.1f}%), señal de buena consistencia atencional."
        )

    if commission_rate >= 20:
        insight_parts.append(
            f"Los errores de comisión fueron altos ({commission_rate:.1f}%), sugiriendo impulsividad o dificultad para inhibir respuestas."
        )
    elif commission_rate >= 10:
        insight_parts.append(
            f"Los errores de comisión fueron moderados ({commission_rate:.1f}%), indicando cierto nivel de impulsividad."
        )
    else:
        insight_parts.append(
            f"Los errores de comisión fueron bajos ({commission_rate:.1f}%), mostrando buen control inhibitorio."
        )

    if variability < 150:
        insight_parts.append(
            f"La variabilidad en los tiempos de respuesta fue baja ({variability:.1f}), reflejando estabilidad atencional."
        )
    elif variability < 300:
        insight_parts.append(
            f"La variabilidad fue moderada ({variability:.1f}), indicando fluctuaciones puntuales en la atención."
        )
    else:
        insight_parts.append(
            f"La variabilidad fue alta ({variability:.1f}), lo que sugiere inestabilidad en la atención sostenida."
        )

    high_blocks = [b for b, v in block_accuracy.items() if v >= 70]
    low_blocks  = [b for b, v in block_accuracy.items() if v < 40]

    if high_blocks:
        insight_parts.append(
            f"Mostró un buen rendimiento en los bloques {', '.join(map(str, high_blocks))}, manteniendo la atención de forma consistente."
        )

    if low_blocks:
        insight_parts.append(
            f"Se observaron dificultades en los bloques {', '.join(map(str, low_blocks))}, donde la precisión cayó significativamente."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms, indicando una velocidad de procesamiento "
        f"{'rápida' if avg_rt < 800 else 'moderada' if avg_rt < 1500 else 'lenta'}."
    )

    insight_text = " ".join(insight_parts)

    metrics: list[dict] = [
        {
            "cognitive_area": "sustained_attention",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "sustained_attention",
            "metric_key": "omission_rate",
            "metric_value": omission_rate,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "inhibition",
            "metric_key": "commission_rate",
            "metric_value": commission_rate,
            "confidence": 0.9,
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
        {
            "cognitive_area": "sustained_attention",
            "metric_key": "block_accuracy_avg",
            "metric_value": block_accuracy_avg,
            "confidence": 0.85,
        },
    ]

    return metrics, insight_text, 0.9
