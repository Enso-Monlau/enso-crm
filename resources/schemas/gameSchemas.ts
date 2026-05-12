// games/gameSchema.ts
import { z } from 'zod';

// ─────────────────────────────────────────────────────────────────────────────
// Campos base compartidos por todos los juegos
// ─────────────────────────────────────────────────────────────────────────────

export const GameResultSchema = z.object({
  numErrors: z.number().int().min(0),
  duration:  z.number().int().min(0),
  detail:    z.array(z.unknown()).min(1),
});

export type GameResult = z.infer<typeof GameResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// ATTENTION
// ─────────────────────────────────────────────────────────────────────────────

// AuditoryAttention
const AuditoryAttentionTrialSchema = z.object({
  ronda:          z.number().int().min(0),
  palabra:        z.string(),
  esObjetivo:     z.boolean(),
  respondio:      z.boolean(),
  tiempoReaccion: z.number().nullable(),
  omision:        z.boolean(),
  comision:       z.boolean(),
  correcto:       z.boolean(),
  conRuido:       z.boolean(),
});

const AuditoryAttentionDetailSchema = z.object({
  gameType:            z.literal('auditoryattention'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  omisiones:           z.number().int().min(0),
  comisiones:          z.number().int().min(0),
  erroresConRuido:     z.number().int().min(0),
  erroresSinRuido:     z.number().int().min(0),
  patronRuido:         z.unknown(),
  detailedResults:     z.array(AuditoryAttentionTrialSchema).min(1),
});

export const AuditoryAttentionResultSchema = GameResultSchema.extend({
  detail: z.array(AuditoryAttentionDetailSchema).length(1),
});
export type AuditoryAttentionResult = z.infer<typeof AuditoryAttentionResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// Gonogo
const GonogoTrialSchema = z.object({
  trialNumber:  z.number().int().min(1),
  type:         z.string(),
  stimulusType: z.enum(['GO', 'NOGO']),
  responseTime: z.number().nullable(),
  correct:      z.boolean(),
  errorType:    z.string().optional(),
  timestamp:    z.number().int().min(0),
});

const GonogoDetailSchema = z.object({
  gameType:            z.literal('gonogo'),
  totalTrials:         z.number().int().min(0),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  commissionErrors:    z.number().int().min(0),
  omissionErrors:      z.number().int().min(0),
  commissionRate:      z.number().min(0),
  omissionRate:        z.number().min(0),
  goAccuracy:          z.number().min(0).max(100),
  nogoAccuracy:        z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  fastestResponse:     z.number().min(0),
  slowestResponse:     z.number().min(0),
  responseVariability: z.number().min(0),
  impulsivityIndex:    z.enum(['high', 'normal']),
  detailedResults:     z.array(GonogoTrialSchema).min(1),
});

export const GonogoResultSchema = GameResultSchema.extend({
  detail: z.array(GonogoDetailSchema).length(1),
});
export type GonogoResult = z.infer<typeof GonogoResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// StopSignal
const StopSignalTrialSchema = z.object({
  trialNumber:    z.number().int().min(1),
  trialType:      z.enum(['go', 'stop']),
  responded:      z.boolean(),
  responseTimeMs: z.number().nullable(),
  ssd:            z.number().nullable(),
  inhibited:      z.boolean(),
  correct:        z.boolean(),
  timestamp:      z.number().int().min(0),
});

const StopSignalDetailSchema = z.object({
   gameType:     z.literal('stopsignal'),
  totalTrials:  z.number().int().min(0),
  totalAnswers: z.number().int().min(0),
  goTrials:        z.number().int().min(0),
  stopTrials:      z.number().int().min(0),
  correctAnswers:  z.number().int().min(0),
  accuracy:        z.number().min(0).max(100),
  goAccuracy:      z.number().min(0).max(100),
  inhibitionRate:  z.number().min(0).max(100),
  failedStops:     z.number().int().min(0),
  omissions:       z.number().int().min(0),
  meanGoRT:        z.number().min(0),
  finalSSD:        z.number().min(0),
  ssrt:            z.number().min(0),
  impulsivityIndex: z.enum(['high', 'normal']),
  detailedResults: z.array(StopSignalTrialSchema).min(1),
});

export const StopSignalResultSchema = GameResultSchema.extend({
  detail: z.array(StopSignalDetailSchema).length(1),
});
export type StopSignalResult = z.infer<typeof StopSignalResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// SustainedAttention
const SustainedAttentionTrialSchema = z.object({
  trialNumber:  z.number().int().min(1),
  stimulus:     z.string(),
  response:     z.enum(['press']).nullable(),
  correct:      z.boolean(),
  responseTime: z.number().nullable(),
  timestamp:    z.number().int().min(0),
  block:        z.number().int().min(0),
});

const BlockStatSchema = z.object({
  block:               z.number().int().min(0),
  hits:                z.number().int().min(0),
  omissions:           z.number().int().min(0),
  commissions:         z.number().int().min(0),
  averageResponseTime: z.number().min(0),
});

const SustainedAttentionDetailSchema = z.object({
  gameType:            z.literal('sustained-attention'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  incorrectAnswers:    z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  fastestResponse:     z.number().min(0),
  slowestResponse:     z.number().min(0),
  omissionErrors:      z.number().int().min(0),
  commissionErrors:    z.number().int().min(0),
  omissionRate:        z.number().min(0).max(100),
  commissionRate:      z.number().min(0).max(100),
  responseVariability: z.number().min(0),
  blockStats:          z.array(BlockStatSchema),
  detailedResults:     z.array(SustainedAttentionTrialSchema).min(1),
});

export const SustainedAttentionResultSchema = GameResultSchema.extend({
  detail: z.array(SustainedAttentionDetailSchema).length(1),
});
export type SustainedAttentionResult = z.infer<typeof SustainedAttentionResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// VisualAttention
const VisualAttentionTrialSchema = z.object({
  ronda:          z.number().int().min(0),
  isTarget:       z.boolean(),
  respondio:      z.boolean(),
  tiempoReaccion: z.number().nullable(),
  omision:        z.boolean(),
  comision:       z.boolean(),
  correcto:       z.boolean(),
});

const VisualAttentionDetailSchema = z.object({
  gameType:            z.literal('visualattention'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  omisiones:           z.number().int().min(0),
  comisiones:          z.number().int().min(0),
  fatigaAtencional:    z.number(),
  detailedResults:     z.array(VisualAttentionTrialSchema).min(1),
});

export const VisualAttentionResultSchema = GameResultSchema.extend({
  detail: z.array(VisualAttentionDetailSchema).length(1),
});
export type VisualAttentionResult = z.infer<typeof VisualAttentionResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// LANGUAGE
// ─────────────────────────────────────────────────────────────────────────────

// FonologiaGame
const FonologiaTaskSchema = z.enum(['rima', 'silabas', 'sustitucion', 'similitud']);

const FonologiaTrialSchema = z.object({
  ronda:       z.number().int().min(0),
  tarea:       FonologiaTaskSchema,
  correcto:    z.boolean(),
  timeout:     z.boolean(),
  tiempoUsado: z.number().min(0),
});

const FonologiaDetailSchema = z.object({
  gameType:            z.literal('fonologia'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  byTask:              z.record(z.string(), z.unknown()),
  detailedResults:     z.array(FonologiaTrialSchema).min(1),
});

export const FonologiaResultSchema = GameResultSchema.extend({
  detail: z.array(FonologiaDetailSchema).length(1),
});
export type FonologiaResult = z.infer<typeof FonologiaResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// KnownWords
const KnownWordsTrialSchema = z.object({
  id:           z.number().int().min(0).optional(),
  text:         z.string(),
  isReal:       z.boolean(),
  userAccepted: z.boolean(),
  correct:      z.boolean(),
  responseTime: z.number().min(0),
});

const KnownWordsDetailSchema = z.object({
  gameType:        z.literal('knownwords'),
  totalAnswers:    z.number().int().min(0),
  correctAnswers:  z.number().int().min(0),
  accuracy:        z.number().min(0).max(100),
  detailedResults: z.array(KnownWordsTrialSchema).min(1),
});

export const KnownWordsResultSchema = GameResultSchema.extend({
  detail: z.array(KnownWordsDetailSchema).length(1),
});
export type KnownWordsResult = z.infer<typeof KnownWordsResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// LexicalDecision
const LexicalDecisionTrialSchema = z.object({
  trialNumber:  z.number().int().min(1),
  word:         z.string(),
  wordType:     z.enum(['real', 'pseudo']),
  frequency:    z.enum(['high', 'low']),
  length:       z.number().int().min(1),
  response:     z.enum(['real', 'pseudo']).nullable(),
  correct:      z.boolean(),
  responseTime: z.number().min(0),
  timeout:      z.boolean(),
});

const LexicalDecisionDetailSchema = z.object({
  gameType:            z.literal('lexical-decision'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  realWordAccuracy:    z.number().min(0).max(100),
  pseudoWordAccuracy:  z.number().min(0).max(100),
  highFreqAvgRT:       z.number().min(0),
  lowFreqAvgRT:        z.number().min(0),
  highFreqErrors:      z.number().int().min(0),
  lowFreqErrors:       z.number().int().min(0),
  rtDelta:             z.number(),
  timeouts:            z.number().int().min(0),
  detailedResults:     z.array(LexicalDecisionTrialSchema).min(1),
});

export const LexicalDecisionResultSchema = GameResultSchema.extend({
  detail: z.array(LexicalDecisionDetailSchema).length(1),
});
export type LexicalDecisionResult = z.infer<typeof LexicalDecisionResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// WordsBox
const WordsBoxTrialSchema = z.object({
  ronda:         z.number().int().min(0),
  categoria:     z.string(),
  seleccionadas: z.array(z.string()),
  correctas:     z.array(z.string()),
  correcto:      z.boolean(),
  timeout:       z.boolean(),
});

const WordsBoxDetailSchema = z.object({
  gameType:            z.literal('wordsbox'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  detailedResults:     z.array(WordsBoxTrialSchema).min(1),
});

export const WordsBoxResultSchema = GameResultSchema.extend({
  detail: z.array(WordsBoxDetailSchema).length(1),
});
export type WordsBoxResult = z.infer<typeof WordsBoxResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// MEMORY
// ─────────────────────────────────────────────────────────────────────────────

// ReverseSequence
const ReverseSequenceTrialSchema = z.object({
  trialNumber:        z.number().int().min(1),
  stimulus:           z.string(),
  response:           z.string(),
  correct:            z.boolean(),
  responseTime:       z.number().min(0),
  type:               z.literal('positions'),
  round:              z.number().int().min(0),
  errorType:          z.string().optional(),
  maxLengthAchieved:  z.number().int().min(0),
  orderErrors:        z.number().int().min(0),
  sequenceType:       z.literal('positions'),
});

const ReverseSequenceDetailSchema = z.object({
  gameType:            z.literal('reverse-sequence-memory'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  incorrectAnswers:    z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  fastestResponse:     z.number().min(0),
  slowestResponse:     z.number().min(0),
  detailedResults:     z.array(ReverseSequenceTrialSchema).min(1),
});

export const ReverseSequenceResultSchema = GameResultSchema.extend({
  detail: z.array(ReverseSequenceDetailSchema).length(1),
});
export type ReverseSequenceResult = z.infer<typeof ReverseSequenceResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// VisualMemory
const VisualMemoryTrialSchema = z.object({
  round:          z.number().int().min(0),
  symbolCount:    z.number().int().min(1),
  askedSymbol:    z.string(),
  correctCell:    z.number().int().min(0),
  chosenCell:     z.number().int().min(0),
  correct:        z.boolean(),
  spatialError:   z.boolean(),
  responseTimeMs: z.number().min(0),
});

const VisualMemoryDetailSchema = z.object({
  gameType:            z.literal('visualmemory'),
  totalAnswers:        z.number().int().min(0),
  totalRounds:         z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  spatialErrors:       z.number().int().min(0),
  maxCapacity:         z.number().int().min(0),
  stabilityScore:      z.number().min(0).max(100),
  detailedResults:     z.array(VisualMemoryTrialSchema).min(1),
});

export const VisualMemoryResultSchema = GameResultSchema.extend({
  detail: z.array(VisualMemoryDetailSchema).length(1),
});
export type VisualMemoryResult = z.infer<typeof VisualMemoryResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// MUSICALS
// ─────────────────────────────────────────────────────────────────────────────

// MelodicSequence
const MelodicSequenceTrialSchema = z.object({
  ronda:              z.number().int().min(0),
  longitud:           z.number().int().min(1),
  inverso:            z.boolean(),
  apoyoVisual:        z.boolean(),
  secuenciaOriginal:  z.array(z.string()),
  secuenciaEsperada:  z.array(z.string()),
  respuestaAlumno:    z.array(z.string()),
  notasCorrectas:     z.number().int().min(0),
  erroresOrden:       z.number().int().min(0),
  correcto:           z.boolean(),
  tiempoRespuesta:    z.number().min(0),
});

const MelodicSequenceDetailSchema = z.object({
  gameType:                   z.literal('melodicsequence'),
  totalAnswers:               z.number().int().min(0),
  correctAnswers:             z.number().int().min(0),
  accuracy:                   z.number().min(0).max(100),
  averageResponseTime:        z.number().min(0),
  mediaNotasCorrectas:        z.number().min(0),
  directoAciertos:            z.number().int().min(0),
  inversoAciertos:            z.number().int().min(0),
  diferenciaDirectoInverso:   z.number(),
  detailedResults:            z.array(MelodicSequenceTrialSchema).min(1),
});

export const MelodicSequenceResultSchema = GameResultSchema.extend({
  detail: z.array(MelodicSequenceDetailSchema).length(1),
});
export type MelodicSequenceResult = z.infer<typeof MelodicSequenceResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// RhythmMemory
const RhythmAttemptSchema = z.object({
  id:           z.string(),
  expectedTime: z.number().min(0),
  actualTime:   z.number().min(0),
  offset:       z.number(),
});

const RhythmMemoryTrialSchema = z.object({
  round:     z.number().int().min(0),
  success:   z.boolean(),
  avgOffset: z.number(),
  attempts:  z.array(RhythmAttemptSchema),
});

const RhythmMemoryDetailSchema = z.object({
  gameType:            z.literal('rhythmMemory'),
  totalRounds:         z.number().int().min(0),
  completedRounds:     z.number().int().min(0),
  avgPrecision:        z.number(),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number(),
  detailedResults:     z.array(RhythmMemoryTrialSchema).min(1),
});

export const RhythmMemoryResultSchema = GameResultSchema.extend({
  detail: z.array(RhythmMemoryDetailSchema).length(1),
});
export type RhythmMemoryResult = z.infer<typeof RhythmMemoryResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// PLANNING
// ─────────────────────────────────────────────────────────────────────────────

// HiddenRule
const HiddenRuleTrialSchema = z.object({
  trialNumber:  z.number().int().min(1),
  stimulus:     z.unknown(),
  response:     z.string(),
  correct:      z.boolean(),
  responseTime: z.number().min(0),
  errorType:    z.string().optional(),
});

const RulePhaseSchema = z.object({
  rule:       z.string(),
  startTrial: z.number().int().min(0),
  endTrial:   z.number().int().min(0),
});

const HiddenRuleDetailSchema = z.object({
  gameType:            z.literal('hiddenrule'),
  totalTrials:         z.number().int().min(0),
  totalAnswers:        z.number().int().min(0),
  correctTrials:       z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  perseverativeErrors: z.number().int().min(0),
  ruleChanges:         z.number().int().min(0),
  rulePhases:          z.array(RulePhaseSchema),
  detailedResults:     z.array(HiddenRuleTrialSchema).min(1),
});

export const HiddenRuleResultSchema = GameResultSchema.extend({
  detail: z.array(HiddenRuleDetailSchema).length(1),
});
export type HiddenRuleResult = z.infer<typeof HiddenRuleResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// LogicalSequences
const LogicalSequencesTrialSchema = z.object({
  trialNumber:  z.number().int().min(1),
  stimulus:     z.unknown(),
  response:     z.unknown(),
  correct:      z.boolean(),
  responseTime: z.number().min(0),
  attempts:     z.number().int().min(1).optional(),
  abandoned:    z.boolean().optional(),
});

const LogicalSequencesDetailSchema = z.object({
  gameType:                z.literal('logical_sequences'),
  totalAnswers:            z.number().int().min(0),
  correctAnswers:          z.number().int().min(0),
  accuracy:                z.number().min(0).max(100),
  averageResponseTime:     z.number().min(0),
  simpleRuleErrors:        z.number().int().min(0),
  doubleRuleErrors:        z.number().int().min(0),
  averageAttemptsPerRound: z.number().min(0),
  abandonCount:            z.number().int().min(0),
  detailedResults:         z.array(LogicalSequencesTrialSchema).min(1),
});

export const LogicalSequencesResultSchema = GameResultSchema.extend({
  detail: z.array(LogicalSequencesDetailSchema).length(1),
});
export type LogicalSequencesResult = z.infer<typeof LogicalSequencesResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// TowerOfHanoi
const TowerOfHanoiMoveSchema = z.object({
  trialNumber:  z.number().int().min(1),
  response:     z.string(),
  correct:      z.boolean(),
  responseTime: z.number().min(0),
  timestamp:    z.number().int().min(0),
});

const TowerOfHanoiDetailSchema = z.object({
  gameType:            z.literal('tower-of-hanoi'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  extraMoves:          z.number().int().min(0),
  retries:             z.number().int().min(0),
  minMoves:            z.number().int().min(1),
  efficiency:          z.number().min(0).max(100),
  strategy:            z.string(),
  completed:           z.boolean(),
  detailedResults:     z.array(TowerOfHanoiMoveSchema).min(0),
});

export const TowerOfHanoiResultSchema = GameResultSchema.extend({
  detail: z.array(TowerOfHanoiDetailSchema).length(1),
});
export type TowerOfHanoiResult = z.infer<typeof TowerOfHanoiResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// TrailMaking
const TrailMakingTrialSchema = z.object({
  trialNumber:  z.number().int().min(1),
  mode:         z.enum(['basic', 'advanced']),
  correct:      z.boolean(),
  responseTime: z.number().min(0).nullable(),
  errors:       z.number().int().min(0).optional(),
  timestamp:    z.number().int().min(0).optional(),
});

const TrailMakingDetailSchema = z.object({
  gameType:            z.literal('trailmaking'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  cognitiveSwitch:     z.number(),
  detailedResults:     z.array(TrailMakingTrialSchema).min(1),
});

export const TrailMakingResultSchema = GameResultSchema.extend({
  detail: z.array(TrailMakingDetailSchema).length(1),
});
export type TrailMakingResult = z.infer<typeof TrailMakingResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// VISUOSPATIAL
// ─────────────────────────────────────────────────────────────────────────────

// ColorDiscrimination
const ColorDiscriminationTrialSchema = z.object({
  trialNumber:  z.number().int().min(1),
  stimulus:     z.unknown(),
  response:     z.string().nullable(),
  correct:      z.boolean(),
  responseTime: z.number().min(0),
  timestamp:    z.number().int().min(0).optional(),
});

const ColorDiscriminationDetailSchema = z.object({
  gameType:            z.literal('colorDiscrimination'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(1),   // 0–1, sin multiplicar por 100
  averageResponseTime: z.number().min(0),
  errorsByFamily:      z.record(z.string(), z.number()),
  detailedResults:     z.array(ColorDiscriminationTrialSchema).min(1),
});

export const ColorDiscriminationResultSchema = GameResultSchema.extend({
  detail: z.array(ColorDiscriminationDetailSchema).length(1),
});
export type ColorDiscriminationResult = z.infer<typeof ColorDiscriminationResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// Cube3d
const Cube3dTrialSchema = z.object({
  ronda:        z.number().int().min(0),
  stimulus:     z.unknown(),
  response:     z.unknown(),
  correct:      z.boolean(),
  responseTime: z.number().min(0),
});

const Cube3dDetailSchema = z.object({
  gameType:            z.literal('cube3d'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  detailedResults:     z.array(Cube3dTrialSchema).min(1),
});

export const Cube3dResultSchema = GameResultSchema.extend({
  detail: z.array(Cube3dDetailSchema).length(1),
});
export type Cube3dResult = z.infer<typeof Cube3dResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// EmbeddedFigures
const EmbeddedFiguresTrialSchema = z.object({
  sceneIndex:   z.number().int().min(0),
  figureId:     z.string().optional(),
  detected:     z.boolean(),
  responseTime: z.number().min(0),
  timestamp:    z.number().int().min(0).optional(),
});

const EmbeddedFiguresDetailSchema = z.object({
  gameType:            z.literal('embeddedFigures'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(1),   // 0–1
  averageResponseTime: z.number().min(0),
  confusionsByShape:   z.record(z.string(), z.number()),
  detailedResults:     z.array(EmbeddedFiguresTrialSchema).min(1),
});

export const EmbeddedFiguresResultSchema = GameResultSchema.extend({
  detail: z.array(EmbeddedFiguresDetailSchema).length(1),
});
export type EmbeddedFiguresResult = z.infer<typeof EmbeddedFiguresResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// Ubongo
const UbongoRoundSchema = z.object({
  round:    z.number().int().min(0),
  solved:   z.boolean(),
  timeUsed: z.number().min(0),
  rotations: z.number().int().min(0),
  attempts:  z.number().int().min(1),
});

const UbongoDetailSchema = z.object({
  gameType:            z.literal('ubongo'),
  totalAnswers:        z.number().int().min(0),
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().min(0),
  totalRotations:      z.number().int().min(0),
  totalAttempts:       z.number().int().min(0),
  detailedResults:     z.array(UbongoRoundSchema).min(1),
});

export const UbongoResultSchema = GameResultSchema.extend({
  detail: z.array(UbongoDetailSchema).length(1),
});
export type UbongoResult = z.infer<typeof UbongoResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// VisualSearch  (ya usaba zod internamente; se re-exporta coherente con el resto)
const VisualSearchTrialSchema = z.object({
  id:              z.string().uuid(),
  found:           z.boolean(),
  responseTime:    z.number().min(0),
  omission:        z.boolean(),
  distractorCount: z.number().int().min(0),
  timestamp:       z.number().int().min(0),
});

const VisualSearchDetailSchema = z.object({
  gameType:            z.literal('visualsearch'),
  gameId:              z.string().uuid(),
  totalTrials:         z.number().int().min(0),
  totalAnswers:        z.number().int().min(0), // ← añadir
  correctAnswers:      z.number().int().min(0),
  accuracy:            z.number().min(0).max(1),
  averageResponseTime: z.number().min(0),
  fatigueIndex:        z.number().nullable(),
  detailedResults:     z.array(VisualSearchTrialSchema).min(1),
});

export const VisualSearchResultSchema = GameResultSchema.extend({
  detail: z.array(VisualSearchDetailSchema).length(1),
});
export type VisualSearchResult = z.infer<typeof VisualSearchResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Union discriminada para validar cualquier resultado sin saber el juego de antemano
// ─────────────────────────────────────────────────────────────────────────────

// export const AnyGameResultSchema = z.discriminatedUnion('gameType', [
//   // Se discrimina por el campo gameType dentro del primer elemento de detail.
//   // Para usarlo: AnyGameDetailSchema.parse(result.detail[0])
// ]).or(z.unknown()); // fallback permisivo si se añaden juegos nuevos

/**
 * Valida el objeto detail[0] de cualquier juego.
 * Usa el campo `gameType` como discriminante.
 */
export const AnyGameDetailSchema = z.discriminatedUnion('gameType', [
  AuditoryAttentionDetailSchema,
  GonogoDetailSchema,
  StopSignalDetailSchema,
  SustainedAttentionDetailSchema,
  VisualAttentionDetailSchema,
  FonologiaDetailSchema,
  KnownWordsDetailSchema, // ← añadir
  LexicalDecisionDetailSchema,
  WordsBoxDetailSchema,
  ReverseSequenceDetailSchema,
  VisualMemoryDetailSchema,
  MelodicSequenceDetailSchema,
  RhythmMemoryDetailSchema,
  HiddenRuleDetailSchema,
  LogicalSequencesDetailSchema,
  TowerOfHanoiDetailSchema,
  TrailMakingDetailSchema,
  ColorDiscriminationDetailSchema,
  Cube3dDetailSchema,
  EmbeddedFiguresDetailSchema,
  UbongoDetailSchema,
  VisualSearchDetailSchema,
]);

export type AnyGameDetail = z.infer<typeof AnyGameDetailSchema>;
