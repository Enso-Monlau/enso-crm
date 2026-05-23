from pydantic import BaseModel
from typing import List, Literal, Union, Dict, Optional, Any

# ---------- WordsBox ----------
class WordsBoxTrial(BaseModel):
    ronda: int
    categoria: str
    seleccionadas: List[str]
    correctas: List[str]
    correcto: bool
    timeout: bool


class WordsBoxDetail(BaseModel):
    gameType: Literal["wordsbox"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    detailedResults: List[WordsBoxTrial]


# ---------- KnownWords ----------
class KnownWordsTrial(BaseModel):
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
    detailedResults: List[KnownWordsTrial]


# ---------- LexicalDecision ----------
class LexicalDecisionTrial(BaseModel):
    trialNumber: int
    word: str
    wordType: Literal["real", "pseudo"]
    frequency: Literal["high", "low"]
    length: int
    response: Optional[Literal["real", "pseudo"]] = None
    correct: bool
    responseTime: float
    timeout: bool


class LexicalDecisionDetail(BaseModel):
    gameType: Literal["lexical-decision"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    realWordAccuracy: float
    pseudoWordAccuracy: float
    highFreqAvgRT: float
    lowFreqAvgRT: float
    highFreqErrors: int
    lowFreqErrors: int
    rtDelta: float
    timeouts: int
    detailedResults: List[LexicalDecisionTrial]


# ---------- PhonologicAwarness ----------
class FonologiaTrial(BaseModel):
    ronda: int
    tarea: Literal["rima", "silabas", "sustitucion", "similitud"]
    correcto: bool
    timeout: bool
    tiempoUsado: float


class FonologiaDetail(BaseModel):
    gameType: Literal["fonologia"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    byTask: Dict[str, Any]
    detailedResults: List[FonologiaTrial]


# ---------- GoNoGo ----------
class GoNoGoTrial(BaseModel):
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
    detailedResults: List[GoNoGoTrial]


# ---------- SustainedAttention ----------
class SustainedAttentionTrial(BaseModel):
    trialNumber: int
    stimulus: str
    response: Optional[Literal["press"]] = None
    correct: bool
    responseTime: Optional[float] = None
    timestamp: int
    block: int


class SustainedAttentionBlockStat(BaseModel):
    block: int
    hits: int
    omissions: int
    commissions: int
    averageResponseTime: float


class SustainedAttentionDetail(BaseModel):
    gameType: Literal["sustained-attention"]
    totalAnswers: int
    correctAnswers: int
    incorrectAnswers: int
    accuracy: float
    averageResponseTime: float
    fastestResponse: float
    slowestResponse: float
    omissionErrors: int
    commissionErrors: int
    omissionRate: float
    commissionRate: float
    responseVariability: float
    blockStats: List[SustainedAttentionBlockStat]
    detailedResults: List[SustainedAttentionTrial]


# ---------- StopSignal ----------
class StopSignalTrial(BaseModel):
    trialNumber: int
    trialType: Literal["go", "stop"]
    responded: bool
    responseTimeMs: Optional[float] = None
    ssd: Optional[float] = None
    inhibited: bool
    correct: bool
    timestamp: int


class StopSignalDetail(BaseModel):
    gameType: Literal["stopsignal"]
    totalTrials: int
    totalAnswers: int
    goTrials: int
    stopTrials: int
    correctAnswers: int
    accuracy: float
    goAccuracy: float
    inhibitionRate: float
    failedStops: int
    omissions: int
    meanGoRT: float
    finalSSD: float
    ssrt: float
    impulsivityIndex: Literal["high", "normal"]
    detailedResults: List[StopSignalTrial]


# ---------- AuditoryAttention ----------
class AuditoryAttentionTrial(BaseModel):
    ronda: int
    palabra: str
    esObjetivo: bool
    respondio: bool
    tiempoReaccion: Optional[float] = None
    omision: bool
    comision: bool
    correcto: bool
    conRuido: bool


class AuditoryAttentionDetail(BaseModel):
    gameType: Literal["auditoryattention"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    omisiones: int
    comisiones: int
    erroresConRuido: int
    erroresSinRuido: int
    patronRuido: Any
    detailedResults: List[AuditoryAttentionTrial]


# ---------- VisualAttention ----------
class VisualAttentionTrial(BaseModel):
    ronda: int
    isTarget: bool
    respondio: bool
    tiempoReaccion: Optional[float] = None
    omision: bool
    comision: bool
    correcto: bool


class VisualAttentionDetail(BaseModel):
    gameType: Literal["visualattention"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    omisiones: int
    comisiones: int
    fatigaAtencional: float
    detailedResults: List[VisualAttentionTrial]


# ---------- ReverseSequence ----------
class ReverseSequenceTrial(BaseModel):
    trialNumber: int
    stimulus: str
    response: str
    correct: bool
    responseTime: float
    type: Literal["positions"]
    round: int
    errorType: Optional[str] = None
    maxLengthAchieved: int
    orderErrors: int
    sequenceType: Literal["positions"]


class ReverseSequenceDetail(BaseModel):
    gameType: Literal["reverse-sequence-memory"]
    totalAnswers: int
    correctAnswers: int
    incorrectAnswers: int
    accuracy: float
    averageResponseTime: float
    fastestResponse: float
    slowestResponse: float
    detailedResults: List[ReverseSequenceTrial]


# ---------- VisualMemory ----------
class VisualMemoryTrial(BaseModel):
    round: int
    symbolCount: int
    askedSymbol: str
    correctCell: int
    chosenCell: int
    correct: bool
    spatialError: bool
    responseTimeMs: float


class VisualMemoryDetail(BaseModel):
    gameType: Literal["visualmemory"]
    totalAnswers: int
    totalRounds: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    spatialErrors: int
    maxCapacity: int
    stabilityScore: float
    detailedResults: List[VisualMemoryTrial]


# ---------- TowerOfHanoi ----------
class TowerOfHanoiMove(BaseModel):
    trialNumber: int
    response: str
    correct: bool
    responseTime: float
    timestamp: int


class TowerOfHanoiDetail(BaseModel):
    gameType: Literal["tower-of-hanoi"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    extraMoves: int
    retries: int
    minMoves: int
    efficiency: float
    strategy: str
    completed: bool
    detailedResults: List[TowerOfHanoiMove]


# ---------- LogicalSequences ----------
class LogicalSequencesTrial(BaseModel):
    trialNumber: int
    stimulus: Any
    response: Any
    correct: bool
    responseTime: float
    attempts: Optional[int] = None
    abandoned: Optional[bool] = None


class LogicalSequencesDetail(BaseModel):
    gameType: Literal["logical_sequences"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    simpleRuleErrors: int
    doubleRuleErrors: int
    averageAttemptsPerRound: float
    abandonCount: int
    detailedResults: List[LogicalSequencesTrial]


# ---------- TrailMaking ----------
class TrailMakingTrial(BaseModel):
    trialNumber: int
    mode: Literal["basic", "advanced"]
    correct: bool
    responseTime: Optional[float] = None
    errors: Optional[int] = 0
    timestamp: Optional[int] = None


class TrailMakingDetail(BaseModel):
    gameType: Literal["trailmaking"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    cognitiveSwitch: float
    detailedResults: List[TrailMakingTrial]


# ---------- HiddenRule ----------
class HiddenRuleTrial(BaseModel):
    trialNumber: int
    stimulus: Any
    response: str
    correct: bool
    responseTime: float
    errorType: Optional[str] = None


class RulePhase(BaseModel):
    rule: str
    startTrial: int
    endTrial: int


class HiddenRuleDetail(BaseModel):
    gameType: Literal["hiddenrule"]
    totalTrials: int
    totalAnswers: int
    correctTrials: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    perseverativeErrors: int
    ruleChanges: int
    rulePhases: List[RulePhase]
    detailedResults: List[HiddenRuleTrial]


# ---------- Ubongo ----------
class UbongoRound(BaseModel):
    round: int
    solved: bool
    timeUsed: float
    rotations: int
    attempts: int


class UbongoDetail(BaseModel):
    gameType: Literal["ubongo"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    totalRotations: int
    totalAttempts: int
    detailedResults: List[UbongoRound]


# ---------- ColorDiscrimination ----------
class ColorDiscriminationTrial(BaseModel):
    trialNumber: int
    stimulus: Any
    response: Optional[str]
    correct: bool
    responseTime: float
    timestamp: Optional[int] = None


class ColorDiscriminationDetail(BaseModel):
    gameType: Literal["colorDiscrimination"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    errorsByFamily: Dict[str, int]
    detailedResults: List[ColorDiscriminationTrial]


# ---------- EmbeddedFigures ----------
class EmbeddedFiguresTrial(BaseModel):
    sceneIndex: int
    figureId: Optional[str] = None
    detected: bool
    responseTime: float
    timestamp: Optional[int] = None


class EmbeddedFiguresDetail(BaseModel):
    gameType: Literal["embeddedFigures"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    confusionsByShape: Dict[str, int]
    detailedResults: List[EmbeddedFiguresTrial]


# ---------- VisualSearch ----------
class VisualSearchTrial(BaseModel):
    id: str
    found: bool
    responseTime: float
    omission: bool
    distractorCount: int
    timestamp: int


class VisualSearchDetail(BaseModel):
    gameType: Literal["visualsearch"]
    gameId: str
    totalTrials: int
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    fatigueIndex: Optional[float] = None
    detailedResults: List[VisualSearchTrial]


# ---------- RhythmMemory ----------
class RhythmMemoryTrial(BaseModel):
    ronda: int
    patronBPM: List[float]
    golpesEsperados: int
    golpesDados: int
    desfases: List[float]
    erroresRitmo: int
    latenciaInicio: float
    precision: float   # 0–100


class RhythmMemoryDetail(BaseModel):
    gameType: Literal["rhythmMemory"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float      # 0–100
    averageResponseTime: float
    detailedResults: List[RhythmMemoryTrial]


# ---------- MelodicSequence ----------
class MelodicSequenceTrial(BaseModel):
    ronda: int
    longitud: int
    inverso: bool
    apoyoVisual: bool
    secuenciaOriginal: List[str]
    secuenciaEsperada: List[str]
    respuestaAlumno: List[str]
    notasCorrectas: int
    erroresOrden: int
    correcto: bool
    tiempoRespuesta: float


class MelodicSequenceDetail(BaseModel):
    gameType: Literal["melodicsequence"]
    totalAnswers: int
    correctAnswers: int
    accuracy: float
    averageResponseTime: float
    mediaNotasCorrectas: float
    directoAciertos: int
    inversoAciertos: int
    diferenciaDirectoInverso: float
    detailedResults: List[MelodicSequenceTrial]


# ---------- Unión de todos los juegos soportados ----------
AnyGameDetailSchema = Union[
    WordsBoxDetail,
    KnownWordsDetail,
    LexicalDecisionDetail,
    FonologiaDetail,
    GoNoGoDetail,
    SustainedAttentionDetail,
    StopSignalDetail,
    AuditoryAttentionDetail,
    VisualAttentionDetail,
    ReverseSequenceDetail,
    VisualMemoryDetail,
    TowerOfHanoiDetail,
    LogicalSequencesDetail,
    TrailMakingDetail,
    UbongoDetail,
    ColorDiscriminationDetail,
    EmbeddedFiguresDetail,
    VisualSearchDetail,
    RhythmMemoryDetail,
    MelodicSequenceDetail,
    HiddenRuleDetail,
]
