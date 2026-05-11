import { z } from 'zod';

// ─────────────────────────────────────────────────────────────────────────────
// SCHEMAS COMPARTIDOS
// ─────────────────────────────────────────────────────────────────────────────

/** Campos base que todos los juegos incluyen en su summary */
const BaseSummarySchema = z.object({
  totalAnswers:        z.number().int().nonnegative(),
  correctAnswers:      z.number().int().nonnegative(),
  accuracy:            z.number().min(0).max(100),
  averageResponseTime: z.number().nonnegative(),
});

// ─────────────────────────────────────────────────────────────────────────────
// 1. GO / NO-GO
// ─────────────────────────────────────────────────────────────────────────────

export const GoNoGoTrialSchema = z.object({
  trialNumber:  z.number().int().positive(),
  stimulusType: z.enum(['GO', 'NOGO']),
  responseTime: z.number().nonnegative().nullable(),
  correct:      z.boolean(),
  type:         z.string(),
  errorType:    z.string().optional(),
  timestamp:    z.number().int().nonnegative(),
});

export const GoNoGoSummarySchema = BaseSummarySchema.extend({
  totalTrials:         z.number().int().nonnegative(),
  commissionErrors:    z.number().int().nonnegative(),
  omissionErrors:      z.number().int().nonnegative(),
  commissionRate:      z.number().min(0).max(100),
  omissionRate:        z.number().min(0).max(100),
  goAccuracy:          z.number().min(0).max(100),
  nogoAccuracy:        z.number().min(0).max(100),
  fastestResponse:     z.number().nonnegative(),
  slowestResponse:     z.number().nonnegative(),
  responseVariability: z.number().nonnegative(),
  impulsivityIndex:    z.enum(['high', 'normal']),
});

export const GoNoGoResultSchema = z.object({
  gameType:        z.literal('gonogo'),
  summary:         GoNoGoSummarySchema,
  detailedResults: z.array(GoNoGoTrialSchema),
});

export type GoNoGoResult = z.infer<typeof GoNoGoResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 2. SUSTAINED ATTENTION
// ─────────────────────────────────────────────────────────────────────────────

// FIX: el juego emite 'avgRT' (no 'avgResponseTime'), y puede ser null cuando
// no hay respuestas en ese bloque. Se corrige aquí el nombre y la nulabilidad.
const BlockStatSchema = z.object({
  block:       z.number().int().nonnegative(),
  hits:        z.number().int().nonnegative(),
  omissions:   z.number().int().nonnegative(),
  commissions: z.number().int().nonnegative(),
  avgRT:       z.number().nonnegative().nullable(),   // era avgResponseTime + nonnegative → CORREGIDO
});

export const SustainedAttentionTrialSchema = z.object({
  trialNumber:  z.number().int().positive(),
  stimulus:     z.string(),
  stimulusType: z.enum(['TARGET', 'DISTRACTOR']),
  response:     z.enum(['press']).nullable(),
  correct:      z.boolean(),
  responseTime: z.number().nonnegative().nullable(),
  errorType:    z.string().optional().nullable(),
  type:         z.string(),
  timestamp:    z.number().int().nonnegative(),
  round:        z.number().int().nonnegative(),
});

export const SustainedAttentionSummarySchema = BaseSummarySchema.extend({
  incorrectAnswers:    z.number().int().nonnegative(),
  fastestResponse:     z.number().nonnegative(),
  slowestResponse:     z.number().nonnegative(),
  omissionErrors:      z.number().int().nonnegative(),
  commissionErrors:    z.number().int().nonnegative(),
  omissionRate:        z.number().min(0).max(100),
  commissionRate:      z.number().min(0).max(100),
  responseVariability: z.number().nonnegative(),
  blockStats:          z.array(BlockStatSchema),
});

export const SustainedAttentionResultSchema = z.object({
  gameType:        z.literal('sustained-attention'),
  summary:         SustainedAttentionSummarySchema,
  detailedResults: z.array(SustainedAttentionTrialSchema),
});

export type SustainedAttentionResult = z.infer<typeof SustainedAttentionResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 3. KNOWN WORDS
// ─────────────────────────────────────────────────────────────────────────────

export const KnownWordsTrialSchema = z.object({
  id:           z.string(),
  text:         z.string(),
  isReal:       z.boolean(),
  userAccepted: z.boolean(),
  correct:      z.boolean(),
  responseTime: z.number().nonnegative(),
});

export const KnownWordsSummarySchema = BaseSummarySchema;

export const KnownWordsResultSchema = z.object({
  gameType:        z.literal('knownwords'),
  summary:         KnownWordsSummarySchema,
  detailedResults: z.array(KnownWordsTrialSchema),
});

export type KnownWordsResult = z.infer<typeof KnownWordsResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 4. WORDS BOX
// ─────────────────────────────────────────────────────────────────────────────

export const WordsBoxTrialSchema = z.object({
  ronda:         z.number().int().nonnegative(),
  categoria:     z.string(),
  seleccionadas: z.array(z.string()),
  correctas:     z.array(z.string()),
  correcto:      z.boolean(),
  timeout:       z.boolean(),
});

export const WordsBoxSummarySchema = BaseSummarySchema;

export const WordsBoxResultSchema = z.object({
  gameType:        z.literal('wordsbox'),
  summary:         WordsBoxSummarySchema,
  detailedResults: z.array(WordsBoxTrialSchema),
});

export type WordsBoxResult = z.infer<typeof WordsBoxResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 5. REVERSE SEQUENCE
// ─────────────────────────────────────────────────────────────────────────────

export const ReverseSequenceTrialSchema = z.object({
  trialNumber:        z.number().int().positive(),
  stimulus:           z.string(),
  response:           z.string(),
  correct:            z.boolean(),
  responseTime:       z.number().nonnegative(),
  type:               z.literal('positions'),
  round:              z.number().int().nonnegative(),
  errorType:          z.string().optional(),
  maxLengthAchieved:  z.number().int().nonnegative(),
  orderErrors:        z.number().int().nonnegative(),
  sequenceType:       z.literal('positions'),
});

export const ReverseSequenceSummarySchema = BaseSummarySchema.extend({
  incorrectAnswers: z.number().int().nonnegative(),
  fastestResponse:  z.number().nonnegative(),
  slowestResponse:  z.number().nonnegative(),
});

export const ReverseSequenceResultSchema = z.object({
  gameType:        z.literal('reverse-sequence-memory'),
  summary:         ReverseSequenceSummarySchema,
  detailedResults: z.array(ReverseSequenceTrialSchema),
});

export type ReverseSequenceResult = z.infer<typeof ReverseSequenceResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 6. LOGICAL SEQUENCES
// ─────────────────────────────────────────────────────────────────────────────

export const LogicalSequencesTrialSchema = z.object({
  correct:               z.boolean(),
  responseTime:          z.number().nonnegative(),
  response:              z.number().nullable(),
  correctAnswer:         z.union([z.number(), z.string()]).optional(),
  sequenceType:          z.enum(['simple', 'double']).optional(),
  attemptsBeforeSuccess: z.number().int().nonnegative(),
  wrongAnswers:          z.array(z.union([z.number(), z.string()])),
  timeout:               z.boolean(),
  abandoned:             z.boolean(),
});

export const LogicalSequencesSummarySchema = BaseSummarySchema.extend({
  simpleRuleErrors:        z.number().int().nonnegative(),
  doubleRuleErrors:        z.number().int().nonnegative(),
  averageAttemptsPerRound: z.number().nonnegative(),
  abandonCount:            z.number().int().nonnegative(),
});

export const LogicalSequencesResultSchema = z.object({
  gameType:        z.literal('logical_sequences'),
  summary:         LogicalSequencesSummarySchema,
  detailedResults: z.array(LogicalSequencesTrialSchema),
});

export type LogicalSequencesResult = z.infer<typeof LogicalSequencesResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 7. TOWER OF HANOI
// ─────────────────────────────────────────────────────────────────────────────

export const TowerOfHanoiMoveSchema = z.object({
  trialNumber:  z.number().int().positive(),
  response:     z.string(),   // "Disco N: origen→destino"
  correct:      z.boolean(),
  responseTime: z.number().nonnegative(),
  timestamp:    z.number().int().nonnegative(),
});

export const TowerOfHanoiSummarySchema = BaseSummarySchema.extend({
  extraMoves:  z.number().int().nonnegative(),
  retries:     z.number().int().nonnegative(),
  minMoves:    z.number().int().positive(),
  efficiency:  z.number().min(0).max(100),
  strategy:    z.string(),
  completed:   z.boolean(),
});

export const TowerOfHanoiResultSchema = z.object({
  gameType:        z.literal('tower-of-hanoi'),
  summary:         TowerOfHanoiSummarySchema,
  detailedResults: z.array(TowerOfHanoiMoveSchema),
});

export type TowerOfHanoiResult = z.infer<typeof TowerOfHanoiResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 8. TRAIL MAKING
// ─────────────────────────────────────────────────────────────────────────────

export const TrailMakingTrialSchema = z.object({
  correct:        z.boolean(),
  responseTime:   z.number().nonnegative(),
  response:       z.null(),
  mode:           z.enum(['basic', 'advanced']),
  errors:         z.number().int().nonnegative(),
  corrections:    z.number().int().nonnegative(),
  nodesCompleted: z.number().int().nonnegative(),
  totalNodes:     z.number().int().positive(),
  timeout:        z.boolean(),
  elapsed:        z.number().nonnegative(),
});

export const TrailMakingSummarySchema = BaseSummarySchema;

export const TrailMakingResultSchema = z.object({
  gameType:        z.literal('trailmaking'),
  summary:         TrailMakingSummarySchema,
  detailedResults: z.array(TrailMakingTrialSchema),
  cognitiveSwitch: z.number().nonnegative().nullable(),
});

export type TrailMakingResult = z.infer<typeof TrailMakingResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 9. RHYTHM MEMORY
// ─────────────────────────────────────────────────────────────────────────────

export const RhythmAttemptSchema = z.object({
  id:           z.string(),
  expectedTime: z.number().nonnegative(),
  actualTime:   z.number().nonnegative(),
  offset:       z.number().nonnegative(),
});

export const RhythmMemoryTrialSchema = z.object({
  round:        z.number().int().nonnegative(),
  success:      z.boolean(),
  avgOffset:    z.number().nonnegative(),
  attempts:     z.array(RhythmAttemptSchema),
});

export const RhythmMemorySummarySchema = BaseSummarySchema.extend({
  totalRounds:     z.number().int().nonnegative(),
  completedRounds: z.number().int().nonnegative(),
  avgPrecision:    z.number().nonnegative(),
});

export const RhythmMemoryResultSchema = z.object({
  gameType:        z.literal('rhythmMemory'),
  summary:         RhythmMemorySummarySchema,
  detailedResults: z.array(RhythmMemoryTrialSchema),
});

export type RhythmMemoryResult = z.infer<typeof RhythmMemoryResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 10. AUDITORY ATTENTION  (nuevo)
// ─────────────────────────────────────────────────────────────────────────────

export const AuditoryAttentionTrialSchema = z.object({
  ronda:          z.number().int().positive(),
  palabra:        z.string(),
  esObjetivo:     z.boolean(),
  respondio:      z.boolean(),
  tiempoReaccion: z.number().nonnegative().nullable(),
  omision:        z.boolean(),
  comision:       z.boolean(),
  correcto:       z.boolean(),
  conRuido:       z.boolean(),
});

export const AuditoryAttentionSummarySchema = BaseSummarySchema.extend({
  omisiones:         z.number().int().nonnegative(),
  comisiones:        z.number().int().nonnegative(),
  erroresConRuido:   z.number().int().nonnegative(),
  erroresSinRuido:   z.number().int().nonnegative(),
  patronRuido:       z.string(),
});

export const AuditoryAttentionResultSchema = z.object({
  gameType:        z.literal('auditoryattention'),
  summary:         AuditoryAttentionSummarySchema,
  detailedResults: z.array(AuditoryAttentionTrialSchema),
});

export type AuditoryAttentionResult = z.infer<typeof AuditoryAttentionResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 11. STOP SIGNAL  (nuevo)
// ─────────────────────────────────────────────────────────────────────────────

export const StopSignalTrialSchema = z.object({
  trialNumber:    z.number().int().positive(),
  trialType:      z.enum(['go', 'stop']),
  responded:      z.boolean(),
  responseTimeMs: z.number().nonnegative().nullable(),
  ssd:            z.number().nonnegative().nullable(),
  inhibited:      z.boolean(),
  correct:        z.boolean(),
  timestamp:      z.number().int().nonnegative(),
});

export const StopSignalSummarySchema = BaseSummarySchema.extend({
  totalTrials:     z.number().int().nonnegative(),
  goTrials:        z.number().int().nonnegative(),
  stopTrials:      z.number().int().nonnegative(),
  goAccuracy:      z.number().min(0).max(100),
  inhibitionRate:  z.number().min(0).max(100),
  failedStops:     z.number().int().nonnegative(),
  omissions:       z.number().int().nonnegative(),
  meanGoRT:        z.number().nonnegative(),
  finalSSD:        z.number().nonnegative(),
  ssrt:            z.number().nonnegative(),
  impulsivityIndex: z.enum(['high', 'normal']),
});

export const StopSignalResultSchema = z.object({
  gameType:        z.literal('stopsignal'),
  summary:         StopSignalSummarySchema,
  detailedResults: z.array(StopSignalTrialSchema),
});

export type StopSignalResult = z.infer<typeof StopSignalResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 12. VISUAL ATTENTION  (nuevo)
// ─────────────────────────────────────────────────────────────────────────────

export const VisualAttentionTrialSchema = z.object({
  ronda:          z.number().int().positive(),
  isTarget:       z.boolean(),
  respondio:      z.boolean(),
  tiempoReaccion: z.number().nonnegative().nullable(),
  omision:        z.boolean(),
  comision:       z.boolean(),
  correcto:       z.boolean(),
});

export const VisualAttentionSummarySchema = BaseSummarySchema.extend({
  omisiones:        z.number().int().nonnegative(),
  comisiones:       z.number().int().nonnegative(),
  fatigaAtencional: z.enum(['alta', 'media', 'baja']),
});

export const VisualAttentionResultSchema = z.object({
  gameType:        z.literal('visualattention'),
  summary:         VisualAttentionSummarySchema,
  detailedResults: z.array(VisualAttentionTrialSchema),
});

export type VisualAttentionResult = z.infer<typeof VisualAttentionResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 13. LEXICAL DECISION  (nuevo)
// ─────────────────────────────────────────────────────────────────────────────

export const LexicalDecisionTrialSchema = z.object({
  trialNumber:  z.number().int().positive(),
  word:         z.string(),
  wordType:     z.enum(['real', 'pseudo']),
  frequency:    z.enum(['high', 'low']),
  length:       z.number().int().positive(),
  response:     z.enum(['real', 'pseudo']).nullable(),
  correct:      z.boolean(),
  responseTime: z.number().nonnegative(),
  timeout:      z.boolean(),
});

export const LexicalDecisionSummarySchema = BaseSummarySchema.extend({
  realWordAccuracy:   z.number().min(0).max(100),
  pseudoWordAccuracy: z.number().min(0).max(100),
  highFreqAvgRT:      z.number().nonnegative(),
  lowFreqAvgRT:       z.number().nonnegative(),
  highFreqErrors:     z.number().int().nonnegative(),
  lowFreqErrors:      z.number().int().nonnegative(),
  rtDelta:            z.number(),   // puede ser negativo
  timeouts:           z.number().int().nonnegative(),
});

export const LexicalDecisionResultSchema = z.object({
  gameType:        z.literal('lexical-decision'),
  summary:         LexicalDecisionSummarySchema,
  detailedResults: z.array(LexicalDecisionTrialSchema),
});

export type LexicalDecisionResult = z.infer<typeof LexicalDecisionResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 14. FONOLOGÍA  (nuevo)
// ─────────────────────────────────────────────────────────────────────────────

const TaskTypeSchema = z.enum(['rima', 'silabas', 'sustitucion', 'similitud']);

export const FonologiaTrialSchema = z.object({
  ronda:       z.number().int().positive(),
  tarea:       TaskTypeSchema,
  correcto:    z.boolean(),
  timeout:     z.boolean(),
  tiempoUsado: z.number().nonnegative(),
});

const TaskStatSchema = z.object({
  total:     z.number().int().nonnegative(),
  correctas: z.number().int().nonnegative(),
});

export const FonologiaSummarySchema = BaseSummarySchema.extend({
  byTask: z.object({
    rima:        TaskStatSchema,
    silabas:     TaskStatSchema,
    sustitucion: TaskStatSchema,
    similitud:   TaskStatSchema,
  }),
});

export const FonologiaResultSchema = z.object({
  gameType:        z.literal('fonologia'),
  summary:         FonologiaSummarySchema,
  detailedResults: z.array(FonologiaTrialSchema),
});

export type FonologiaResult = z.infer<typeof FonologiaResultSchema>;



// ─────────────────────────────────────────────────────────────────────────────
// 15. VISUAL MEMORY  (nuevo)
// ─────────────────────────────────────────────────────────────────────────────

export const VisualMemoryTrialSchema = z.object({
  round:          z.number().int().positive(),
  symbolCount:    z.number().int().positive(),
  askedSymbol:    z.string(),
  correctCell:    z.number().int().nonnegative(),
  chosenCell:     z.number().int().nonnegative(),
  correct:        z.boolean(),
  spatialError:   z.boolean(),
  responseTimeMs: z.number().nonnegative(),
});

export const VisualMemorySummarySchema = BaseSummarySchema.extend({
  totalRounds:    z.number().int().positive(),
  spatialErrors:  z.number().int().nonnegative(),
  maxCapacity:    z.number().int().nonnegative(),
  stabilityScore: z.number().min(0).max(100),
});

export const VisualMemoryResultSchema = z.object({
  gameType:        z.literal('visualmemory'),
  summary:         VisualMemorySummarySchema,
  detailedResults: z.array(VisualMemoryTrialSchema),
});

export type VisualMemoryResult = z.infer<typeof VisualMemoryResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 16. MELODIC SEQUENCE  (nuevo)
// ─────────────────────────────────────────────────────────────────────────────

export const MelodicSequenceTrialSchema = z.object({
  ronda:              z.number().int().positive(),
  longitud:           z.number().int().positive(),
  inverso:            z.boolean(),
  apoyoVisual:        z.boolean(),
  secuenciaOriginal:  z.array(z.string()),
  secuenciaEsperada:  z.array(z.string()),
  respuestaAlumno:    z.array(z.string()),
  notasCorrectas:     z.number().int().nonnegative(),
  erroresOrden:       z.number().int().nonnegative(),
  correcto:           z.boolean(),
  tiempoRespuesta:    z.number().nonnegative(),
});

export const MelodicSequenceSummarySchema = BaseSummarySchema.extend({
  mediaNotasCorrectas:      z.number().nonnegative(),
  directoAciertos:          z.number().int().nonnegative(),
  inversoAciertos:          z.number().int().nonnegative(),
  diferenciaDirectoInverso: z.string(),
});

export const MelodicSequenceResultSchema = z.object({
  gameType:        z.literal('melodicsequence'),
  summary:         MelodicSequenceSummarySchema,
  detailedResults: z.array(MelodicSequenceTrialSchema),
});

export type MelodicSequenceResult = z.infer<typeof MelodicSequenceResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// UNION: cualquier resultado de juego
// ─────────────────────────────────────────────────────────────────────────────

export const AnyGameResultSchema = z.discriminatedUnion('gameType', [
  GoNoGoResultSchema,
  SustainedAttentionResultSchema,
  KnownWordsResultSchema,
  WordsBoxResultSchema,
  ReverseSequenceResultSchema,
  LogicalSequencesResultSchema,
  TowerOfHanoiResultSchema,
  TrailMakingResultSchema,
  RhythmMemoryResultSchema,
  MelodicSequenceResultSchema,
  AuditoryAttentionResultSchema,
  StopSignalResultSchema,
  VisualAttentionResultSchema,
  LexicalDecisionResultSchema,
  FonologiaResultSchema,
  VisualMemoryResultSchema,
]);

export type AnyGameResult = z.infer<typeof AnyGameResultSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: valida y devuelve el resultado o lanza un error descriptivo
// ─────────────────────────────────────────────────────────────────────────────

export function validateGameResult(raw: unknown): AnyGameResult {
  const parsed = AnyGameResultSchema.safeParse(raw);
  if (!parsed.success) {
    console.error('[gameSchemas] Resultado inválido:', parsed.error.flatten());
    throw new Error(
      `Resultado de juego inválido: ${JSON.stringify(parsed.error.flatten().fieldErrors, null, 2)}`
    );
  }
  return parsed.data;
}

/**
 * Versión "segura" que devuelve `null` en vez de lanzar.
 * Útil para guardar en BD sin crashear la app si hay un bug en el juego.
 */
export function safeValidateGameResult(
  raw: unknown
): { success: true; data: AnyGameResult } | { success: false; errors: z.ZodError } {
  const parsed = AnyGameResultSchema.safeParse(raw);
  if (parsed.success) return { success: true, data: parsed.data };
  return { success: false, errors: parsed.error };
}
