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
    TrailMakingDetail,
    UbongoDetail,
    ColorDiscriminationDetail,
    EmbeddedFiguresDetail,
    VisualSearchDetail,
    RhythmMemoryDetail,
    MelodicSequenceDetail,
    HiddenRuleDetail,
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
from analyzers.trailmaking import analyze_trailmaking
from analyzers.ubongo import analyze_ubongo
from analyzers.color_discrimination import analyze_color_discrimination
from analyzers.embedded_figures import analyze_embedded_figures
from analyzers.visual_search import analyze_visual_search
from analyzers.rhythm_memory import analyze_rhythm_memory
from analyzers.melodic_sequence import analyze_melodic_sequence
from analyzers.hidden_rule import analyze_hiddenrule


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
    
    if isinstance(detail, TrailMakingDetail):
        return analyze_trailmaking(detail)

    if isinstance(detail, UbongoDetail):
        return analyze_ubongo(detail)

    if isinstance(detail, ColorDiscriminationDetail):
        return analyze_color_discrimination(detail)

    if isinstance(detail, EmbeddedFiguresDetail):
        return analyze_embedded_figures(detail)

    if isinstance(detail, VisualSearchDetail):
        return analyze_visual_search(detail)

    if isinstance(detail, RhythmMemoryDetail):
        return analyze_rhythm_memory(detail)

    if isinstance(detail, MelodicSequenceDetail):
        return analyze_melodic_sequence(detail)

    if isinstance(detail, HiddenRuleDetail):
        return analyze_hiddenrule(detail)

    return [], "Juego no soportado todavía por ensō-Insight.", 0.0
