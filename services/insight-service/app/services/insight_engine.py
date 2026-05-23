from models.schemas import (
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
    AnyGameDetailSchema,
)

from analyzers.wordsbox import analyze_wordsbox
from analyzers.knownwords import analyze_knownwords
from analyzers.lexical_decision import analyze_lexical_decision
from analyzers.phonologic_awarness import analyze_fonologia
from analyzers.gonogo import analyze_gonogo
from analyzers.sustained_attention import analyze_sustained_attention
from analyzers.stop_signal import analyze_stopsignal
from analyzers.auditory_attention import analyze_auditory_attention
from analyzers.visual_attention import analyze_visual_attention
from analyzers.reverse_sequence import analyze_reverse_sequence
from analyzers.visual_memory import analyze_visual_memory
from analyzers.tower_of_hanoi import analyze_tower_of_hanoi
from analyzers.logical_sequences import analyze_logical_sequences


def analyze_game_session(detail: AnyGameDetailSchema):
    if isinstance(detail, WordsBoxDetail):
        return analyze_wordsbox(detail)

    if isinstance(detail, KnownWordsDetail):
        return analyze_knownwords(detail)

    if isinstance(detail, LexicalDecisionDetail):
        return analyze_lexical_decision(detail)
    
    if isinstance(detail, FonologiaDetail):
        return analyze_fonologia(detail)

    if isinstance(detail, GoNoGoDetail):
        return analyze_gonogo(detail)

    if isinstance(detail, SustainedAttentionDetail):
        return analyze_sustained_attention(detail)
    
    if isinstance(detail, StopSignalDetail):
        return analyze_stopsignal(detail)

    if isinstance(detail, AuditoryAttentionDetail):
        return analyze_auditory_attention(detail)

    if isinstance(detail, VisualAttentionDetail):
        return analyze_visual_attention(detail)

    if isinstance(detail, ReverseSequenceDetail):
        return analyze_reverse_sequence(detail)

    if isinstance(detail, VisualMemoryDetail):
        return analyze_visual_memory(detail)

    if isinstance(detail, TowerOfHanoiDetail):
        return analyze_tower_of_hanoi(detail)

    if isinstance(detail, LogicalSequencesDetail):
        return analyze_logical_sequences(detail)

    return [], "Juego no soportado todavía por ensō-Insight.", 0.0
