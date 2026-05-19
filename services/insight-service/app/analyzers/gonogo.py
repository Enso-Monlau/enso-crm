import pandas as pd

def analyze_gonogo(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([r.dict() for r in detail.detailedResults])

    accuracy = float(detail.accuracy)
    commission = detail.commissionErrors
    omission = detail.omissionErrors
    avg_rt = float(detail.averageResponseTime or 0)

    metrics: list[dict] = [
        {
            "cognitive_area": "inhibition",
            "metric_key": "commission_errors",
            "metric_value": commission,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "sustained_attention",
            "metric_key": "omission_errors",
            "metric_value": omission,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "attention",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
    ]

    insight_text = (
        f"En Go/No-Go, el alumno obtuvo una precisión de {accuracy:.1f}%, "
        f"con {commission} errores de comisión y {omission} de omisión. "
        f"El tiempo de respuesta medio fue de {avg_rt:.0f} ms. "
        "Esto aporta información sobre control inhibitorio y atención sostenida."
    )

    return metrics, insight_text, 0.9
