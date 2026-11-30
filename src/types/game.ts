export type Difficulty = 'iniciante' | 'intermediario' | 'avancado';

export interface Level {
  id: number;
  number: number;
  title: string;
  category: string;
  difficulty: Difficulty;
  databaseId: string;
  missionGoal: string;
  storyContext?: string;
  expectedSql: string;
  conceptsTaught: string[];
  hints: string[];
  maxTimeTargetSeconds?: number;
}

export interface LevelResult {
  completed: boolean;
  stars: number;
  bestTimeSeconds?: number;
  hintsUsed?: number;
  completedAt?: string;
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

export interface GameState {
  currentLevelId: number;
  gameMode: 'campaign' | 'sandbox';
  activeDatabaseId: string;
  progress: Record<number, LevelResult>;
  earnedBadges: string[];
  soundEffects: boolean;
  hintsOpen: boolean;
}
