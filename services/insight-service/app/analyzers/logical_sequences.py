import pandas as pd

def analyze_logical_sequences(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime)
    simple_errors = int(detail.simpleRuleErrors)
    double_errors = int(detail.doubleRuleErrors)
    avg_attempts = float(detail.averageAttemptsPerRound)
    abandon_count = int(detail.abandonCount)

    attempts_stats = (
        df.groupby("attempts")["correct"]
          .mean()
          .mul(100)
          .dropna()
          .to_dict()
    )

    metrics: list[dict] = [
        {
            "cognitive_area": "logical_reasoning",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "logical_reasoning",
            "metric_key": "simple_rule_errors",
            "metric_value": simple_errors,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "logical_reasoning",
            "metric_key": "double_rule_errors",
            "metric_value": double_errors,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "avg_attempts_per_round",
            "metric_value": avg_attempts,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "executive_function",
            "metric_key": "abandon_count",
            "metric_value": abandon_count,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "logical_reasoning",
            "metric_key": "accuracy_by_attempts",
            "metric_value": attempts_stats,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
    ]

    insight_text = (
        f"En Logical Sequences, el alumno obtuvo una precisión de {accuracy:.1f}%. "
        f"Se registraron {simple_errors} errores en reglas simples y {double_errors} en reglas dobles, "
        "indicadores clave de razonamiento lógico y flexibilidad cognitiva. "
        f"El promedio de intentos por ronda fue de {avg_attempts:.1f}, "
        f"con {abandon_count} rondas abandonadas. "
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms. "
        f"La precisión según número de intentos fue: {attempts_stats}. "
        "Estos resultados aportan información sobre deducción de reglas, resolución de problemas y control ejecutivo."
    )

    return metrics, insight_text, 0.9
