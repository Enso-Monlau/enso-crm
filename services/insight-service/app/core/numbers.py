"""Utilidades numéricas: JSON no admite NaN ni Infinity."""

import logging
import math

logger = logging.getLogger(__name__)


def is_finite(value) -> bool:
    try:
        return math.isfinite(float(value))
    except (TypeError, ValueError):
        return False


def finite_metrics(metrics: list[dict]) -> list[dict]:
    """
    Descarta métricas con NaN/Infinity. JSON no los admite: una sola métrica
    así hacía que /analyze respondiera 500 y se perdiera todo el análisis.
    """
    dropped = [m.get("metric_key") for m in metrics if not is_finite(m.get("metric_value"))]
    if dropped:
        logger.warning("Métricas no finitas descartadas: %s", dropped)

    return [
        {**m, "confidence": m.get("confidence") if is_finite(m.get("confidence")) else 0.0}
        for m in metrics
        if is_finite(m.get("metric_value"))
    ]

