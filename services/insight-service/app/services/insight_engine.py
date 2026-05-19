from models.schemas import (
    KnownWordsDetail,
    GoNoGoDetail,
    AnyGameDetailSchema,
)
from analyzers.knownwords import analyze_knownwords
from analyzers.gonogo import analyze_gonogo

def analyze_game_session(detail: AnyGameDetailSchema):
    if isinstance(detail, KnownWordsDetail):
        return analyze_knownwords(detail)

    if isinstance(detail, GoNoGoDetail):
        return analyze_gonogo(detail)

    return [], "Juego no soportado todavía por ensō-Insight.", 0.0
