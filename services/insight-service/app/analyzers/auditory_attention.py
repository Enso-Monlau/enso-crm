import pandas as pd

def analyze_auditory_attention(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime)
    omisiones = int(detail.omisiones)
    comisiones = int(detail.comisiones)
    errores_ruido = int(detail.erroresConRuido)
    errores_sin_ruido = int(detail.erroresSinRuido)

    ruido_stats = (
        df.groupby("conRuido")["correcto"]
          .mean()
          .mul(100)
          .rename({True: "con_ruido", False: "sin_ruido"})
          .to_dict()
    )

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
            "metric_key": "noise_accuracy",
            "metric_value": ruido_stats,
            "confidence": 0.85,
        },
    ]

    insight_text = (
        f"En Auditory Attention, el alumno obtuvo una precisión general de {accuracy:.1f}%. "
        f"Se registraron {omisiones} omisiones y {comisiones} comisiones. "
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms. "
        f"El rendimiento con ruido fue de {ruido_stats.get('con_ruido', 0):.1f}%, "
        f"mientras que sin ruido fue de {ruido_stats.get('sin_ruido', 0):.1f}%. "
        "Esto aporta información sobre atención auditiva selectiva, resistencia a la interferencia y velocidad de procesamiento."
    )

    return metrics, insight_text, 0.9
