from app.analyzers.knownwords import analyze_knownwords
from app.analyzers.gonogo import analyze_gonogo

def analyze_session(session):
    game_type = session["data"].get("gameType")

    if game_type == "knownwords":
        return analyze_knownwords(session)

    if game_type == "gonogo":
        return analyze_gonogo(session)

    return {
        "session_id": session["id"],
        "student_id": session["student_id"],
        "metrics": [],
        "message": f"No analyzer implemented for gameType={game_type}"
    }
