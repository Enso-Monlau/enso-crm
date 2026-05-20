import pandas as pd

def analyze_sustained_attention(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])
    blocks = pd.DataFrame([b.dict() for b in detail.blockStats])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime)
    omission_rate = float(detail.omissionRate)
    commission_rate = float(detail.commissionRate)
    variability = float(detail.responseVariability)

    block_accuracy = (
        blocks.assign(total=lambda x: x["hits"] + x["omissions"] + x["commissions"])
              .assign(acc=lambda x: (x["hits"] / x["total"]) * 100)
              [["block", "acc"]]
              .set_index("block")["acc"]
              .to_dict()
    )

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
            "metric_key": "block_accuracy",
            "metric_value": block_accuracy,
            "confidence": 0.85,
        },
    ]

    insight_text = (
        f"En Sustained Attention, el alumno obtuvo una precisión general de {accuracy:.1f}%. "
        f"La tasa de omisiones fue de {omission_rate:.1f}% y la de comisiones de {commission_rate:.1f}%. "
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms. "
        f"La variabilidad en los tiempos de respuesta fue de {variability:.1f}, "
        f"indicando {'estabilidad' if variability < 200 else 'fluctuaciones'} en la atención sostenida. "
        f"El rendimiento por bloques muestra: {block_accuracy}. "
        "Esto aporta información sobre atención sostenida, control inhibitorio y consistencia temporal."
    )

    return metrics, insight_text, 0.9
