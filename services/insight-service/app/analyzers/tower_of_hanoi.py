import pandas as pd

def analyze_tower_of_hanoi(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([m.dict() for m in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime)
    extra_moves = int(detail.extraMoves)
    retries = int(detail.retries)
    min_moves = int(detail.minMoves)
    efficiency = float(detail.efficiency)
    strategy = detail.strategy
    completed = detail.completed

    metrics: list[dict] = [
        {
            "cognitive_area": "executive_function",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "efficiency",
            "metric_value": efficiency,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "extra_moves",
            "metric_value": extra_moves,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "retries",
            "metric_value": retries,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "strategy",
            "metric_value": strategy,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "completed",
            "metric_value": completed,
            "confidence": 0.85,
        },
    ]

    insight_text = (
        f"En Tower of Hanoi, el alumno obtuvo una precisión de {accuracy:.1f}%. "
        f"La eficiencia fue del {efficiency:.1f}%, con {extra_moves} movimientos extra "
        f"respecto al mínimo posible ({min_moves}). "
        f"Se registraron {retries} reinicios durante la resolución. "
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms. "
        f"La estrategia identificada fue: '{strategy}'. "
        f"El puzzle fue {'completado' if completed else 'no completado'}. "
        "Estos resultados aportan información sobre planificación, control ejecutivo, "
        "resolución de problemas y eficiencia estratégica."
    )

    return metrics, insight_text, 0.9
