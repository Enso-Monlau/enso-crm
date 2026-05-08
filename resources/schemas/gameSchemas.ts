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

const BlockStatSchema = z.object({
  block:           z.number().int().nonnegative(),
  hits:            z.number().int().nonnegative(),
  omissions:       z.number().int().nonnegative(),
  commissions:     z.number().int().nonnegative(),
  avgResponseTime: z.number().nonnegative(),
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
