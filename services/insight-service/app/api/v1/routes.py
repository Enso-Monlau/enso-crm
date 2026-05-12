from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.core.database import get_db

router = APIRouter()

@router.get("/sessions")
def list_sessions(db: Session = Depends(get_db)):
    """
    Devuelve las sesiones de juego almacenadas en enso_games_sessions.
    """
    rows = db.execute(text("""
        SELECT 
            id,
            collection_game_id,
            student_id,
            data,
            is_valid,
            played_at
        FROM enso_games_sessions
        ORDER BY played_at DESC
        LIMIT 50
    """)).fetchall()

    sessions = [dict(row._mapping) for row in rows]

    return {"sessions": sessions}

@router.get("/analyze/{session_id}")
def analyze_session_by_id(session_id: int, db: Session = Depends(get_db)):
    row = db.execute(text("""
        SELECT 
            id,
            collection_game_id,
            student_id,
            data,
            is_valid,
            played_at
        FROM enso_games_sessions
        WHERE id = :id
    """), {"id": session_id}).fetchone()

    if not row:
        return {"error": "Session not found"}

    session = dict(row._mapping)

    from app.services.insight_engine import analyze_session
    return analyze_session(session)

