import { QueryResult } from '../types/sql';
import { Level } from '../types/game';

export interface ValidationResult {
  isCorrect: boolean;
  stars: number;
  message: string;
  divergenceDetails?: string;
  expectedRowCount?: number;
  actualRowCount?: number;
}

export function validateSolution(
  userResult: QueryResult,
  expectedResult: QueryResult,
  level: Level,
  hintsUsed: number = 0,
  timeSpentSeconds: number = 0
): ValidationResult {
  if (userResult.error) {
    return {
      isCorrect: false,
      stars: 0,
      message: `A consulta gerou um erro de execução: ${userResult.error}`,
    };
  }

  if (expectedResult.error) {
    return {
      isCorrect: false,
      stars: 0,
      message: `Erro interno no gabarito: ${expectedResult.error}`,
    };
  }

  // quantidade de linhas
  if (userResult.rowCount !== expectedResult.rowCount) {
    return {
      isCorrect: false,
      stars: 0,
      message: `A quantidade de linhas retornadas (${userResult.rowCount}) difere do esperado (${expectedResult.rowCount}). Revise os filtros no nó Filtrar Dados.`,
      expectedRowCount: expectedResult.rowCount,
      actualRowCount: userResult.rowCount,
    };
  }

  // colunas
  if (userResult.columns.length !== expectedResult.columns.length) {
    return {
      isCorrect: false,
      stars: 0,
      message: `Você selecionou ${userResult.columns.length} coluna(s), mas o objetivo exige ${expectedResult.columns.length}.`,
    };
  }

  // valores
  const userRowsStr = userResult.rows.map((r) => r.map((c) => String(c ?? '').toLowerCase().trim()).join('|')).sort();
  const expRowsStr = expectedResult.rows.map((r) => r.map((c) => String(c ?? '').toLowerCase().trim()).join('|')).sort();

  for (let i = 0; i < expRowsStr.length; i++) {
    if (userRowsStr[i] !== expRowsStr[i]) {
      return {
        isCorrect: false,
        stars: 0,
        message: 'Os registros retornados contêm valores diferentes dos esperados pela missão.',
      };
    }
  }

  // estrelas
  let stars = 3;
  if (hintsUsed > 0) stars = Math.max(1, stars - hintsUsed);
  if (level.maxTimeTargetSeconds && timeSpentSeconds > level.maxTimeTargetSeconds) {
    stars = Math.max(1, stars - 1);
  }

  return {
    isCorrect: true,
    stars,
    message: 'Parabéns! Sua consulta retornou exatamente os dados exigidos pelo objetivo da missão.',
    expectedRowCount: expectedResult.rowCount,
    actualRowCount: userResult.rowCount,
  };
}
