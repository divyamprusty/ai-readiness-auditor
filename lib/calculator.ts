import type {
  TechnicalAccessibilityResult,
  SemanticAnalysisResult,
  EntityAnalysisResult,
  TrainingFormatAnalysisResult,
} from './types';

const TECHNICAL_WEIGHT = 0.20;
const SEMANTIC_WEIGHT = 0.30;
const ENTITY_WEIGHT = 0.30;
const TRAINING_WEIGHT = 0.20;

export function calculateScore(results: {
  technical: TechnicalAccessibilityResult;
  semantic: SemanticAnalysisResult;
  entity: EntityAnalysisResult;
  trainingFormat: TrainingFormatAnalysisResult;
}): number {
  const { technical, semantic, entity, trainingFormat } = results;

  const weightedScore =
    technical.score * TECHNICAL_WEIGHT +
    semantic.score * SEMANTIC_WEIGHT +
    entity.score * ENTITY_WEIGHT +
    trainingFormat.score * TRAINING_WEIGHT;

  const finalScore = Math.round(weightedScore);
  return Math.max(0, Math.min(100, finalScore));
}
