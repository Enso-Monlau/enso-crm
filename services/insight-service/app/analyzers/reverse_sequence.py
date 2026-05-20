import pandas as pd

def analyze_reverse_sequence(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime)
    fastest = float(detail.fastestResponse)
    slowest = float(detail.slowestResponse)

    max_length = int(df["maxLengthAchieved"].max())

    order_errors = int(df["orderErrors"].sum())

    metrics: list[dict] = [
        {
            "cognitive_area": "working_memory",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "working_memory",
            "metric_key": "max_length_achieved",
            "metric_value": max_length,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "working_memory",
            "metric_key": "order_errors",
            "metric_value": order_errors,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
    ]

    insight_text = (
        f"En Reverse Sequence, el alumno obtuvo una precisión de {accuracy:.1f}%. "
        f"La longitud máxima alcanzada fue de {max_length} elementos, "
        f"un indicador clave de memoria de trabajo inversa. "
        f"Se registraron {order_errors} errores de orden. "
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms "
        f"(rango: {fastest:.0f}–{slowest:.0f} ms). "
        "Estos resultados aportan información sobre memoria de trabajo, manipulación secuencial y velocidad de procesamiento."
    )

    return metrics, insight_text, 0.9
