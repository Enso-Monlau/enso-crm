import pandas as pd

def analyze_fonologia(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    df["correcto"] = df["correcto"].astype(bool)
    df["tarea"] = df["tarea"].astype(str)

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)

    try:
        task_acc = (
            df.groupby("tarea")["correcto"]
            .mean()
            .mul(100)
            .round(1)
            .to_dict()
        )
    except Exception:
        task_acc = {}

    task_acc_avg = (
        sum(task_acc.values()) / len(task_acc)
        if task_acc else 0
    )

    high = [t for t, v in task_acc.items() if v >= 70]
    mid  = [t for t, v in task_acc.items() if 40 <= v < 70]
    low  = [t for t, v in task_acc.items() if v < 40]

    insight_parts = []

    if accuracy >= 75:
        insight_parts.append(
            f"El alumno mostró una conciencia fonológica sólida, con una precisión global del {accuracy:.1f}%."
        )
    elif accuracy >= 50:
        insight_parts.append(
            f"El rendimiento fonológico fue moderado (precisión del {accuracy:.1f}%), indicando habilidades funcionales pero con áreas a reforzar."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), lo que sugiere dificultades en la manipulación de sonidos y la discriminación fonológica."
        )

    if high:
        insight_parts.append(
            f"Mostró un buen desempeño en las tareas de {', '.join(high)}, indicando dominio en esos procesos fonológicos."
        )

    if mid:
        insight_parts.append(
            f"El rendimiento fue intermedio en {', '.join(mid)}, con respuestas correctas pero cierta inconsistencia."
        )

    if low:
        insight_parts.append(
            f"Se observaron dificultades en {', '.join(low)}, lo que podría reflejar problemas específicos en la segmentación, sustitución o comparación de sonidos."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms, reflejando una velocidad de procesamiento {'rápida' if avg_rt < 800 else 'moderada' if avg_rt < 1500 else 'lenta'}."
    )

    insight_text = " ".join(insight_parts)

    metrics: list[dict] = [
        {
            "cognitive_area": "phonological_processing",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "phonological_processing",
            "metric_key": "task_accuracy_avg",
            "metric_value": task_acc_avg,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "average_response_time",
            "metric_value": avg_rt,
            "confidence": 0.8,
        },
    ]

    return metrics, insight_text, 0.9
