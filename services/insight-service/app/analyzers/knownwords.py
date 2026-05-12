def analyze_knownwords(session):
    data = session["data"]
    summary = data.get("summary", {})

    metrics = [
        {
            "cognitive_area": "language",
            "metric_key": "accuracy",
            "metric_value": summary.get("accuracy", 0),
            "confidence": 0.9
        },
        {
            "cognitive_area": "language",
            "metric_key": "average_response_time",
            "metric_value": summary.get("averageResponseTime", 0),
            "confidence": 0.9
        }
    ]

    return {
        "session_id": session["id"],
        "student_id": session["student_id"],
        "metrics": metrics
    }
