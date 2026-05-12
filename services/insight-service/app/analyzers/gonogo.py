def analyze_gonogo(session):
    data = session["data"]
    summary = data.get("summary", {})

    metrics = [
        {
            "cognitive_area": "attention",
            "metric_key": "accuracy",
            "metric_value": summary.get("accuracy", 0),
            "confidence": 0.9
        },
        {
            "cognitive_area": "attention",
            "metric_key": "commission_rate",
            "metric_value": summary.get("commissionRate", 0),
            "confidence": 0.9
        },
        {
            "cognitive_area": "attention",
            "metric_key": "omission_rate",
            "metric_value": summary.get("omissionRate", 0),
            "confidence": 0.9
        },
        {
            "cognitive_area": "attention",
            "metric_key": "response_variability",
            "metric_value": summary.get("responseVariability", 0),
            "confidence": 0.9
        }
    ]

    return {
        "session_id": session["id"],
        "student_id": session["student_id"],
        "metrics": metrics
    }
