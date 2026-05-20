from pydantic import BaseModel
from typing import List, Literal, Union, Optional, Any

# ---------- KnownWords ----------
class KnownWordsResult(BaseModel):
    id: Optional[int] = None
    text: str
    isReal: bool
    userAccepted: bool
    correct: bool
    responseTime: Optional[float] = None

class KnownWordsDetail(BaseModel):
    gameType: Literal["knownwords"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    detailedResults: List[KnownWordsResult]

# ---------- GoNoGo ----------
class GoNoGoResult(BaseModel):
    trialNumber: int
    type: str
    stimulusType: Literal["GO", "NOGO"]
    responseTime: Optional[float] = None
    correct: bool
    errorType: Optional[str] = None
    timestamp: int

class GoNoGoDetail(BaseModel):
    gameType: Literal["gonogo"]
    totalTrials: int
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    commissionErrors: int
    omissionErrors: int
    commissionRate: float
    omissionRate: float
    goAccuracy: float
    nogoAccuracy: float
    averageResponseTime: float
    fastestResponse: float
    slowestResponse: float
    responseVariability: float
    impulsivityIndex: Literal["high", "normal"]
    detailedResults: List[GoNoGoResult]

# ---------- Unión de todos los juegos soportados ----------
AnyGameDetailSchema = Union[
    KnownWordsDetail,
    GoNoGoDetail,
]
