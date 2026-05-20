import pandas as pd

def analyze_visual_attention(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime)
    omisiones = int(detail.omisiones)
    comisiones = int(detail.comisiones)
    fatiga = float(detail.fatigaAtencional)

    stim_stats = (
        df.groupby("isTarget")["correcto"]
          .mean()
          .mul(100)
          .rename({True: "target", False: "no_target"})
          .to_dict()
    )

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
            "cognitive_area": "attention_stability",
            "metric_key": "fatigue_index",
            "metric_value": fatiga,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "visual_attention",
            "metric_key": "stimulus_accuracy",
            "metric_value": stim_stats,
            "confidence": 0.85,
        },
    ]

    insight_text = (
        f"En Visual Attention, el alumno obtuvo una precisión general de {accuracy:.1f}%. "
        f"Se registraron {omisiones} omisiones y {comisiones} comisiones. "
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms. "
        f"La precisión en estímulos objetivo fue de {stim_stats.get('target', 0):.1f}%, "
        f"mientras que en estímulos no objetivo fue de {stim_stats.get('no_target', 0):.1f}%. "
        f"El índice de fatiga atencional fue de {fatiga:.2f}, "
        "lo que aporta información sobre la estabilidad atencional a lo largo de la tarea."
    )

    return metrics, insight_text, 0.9
