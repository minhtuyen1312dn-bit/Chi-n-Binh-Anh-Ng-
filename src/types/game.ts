export type QuestionType = 'mcq' | 'written';

export type SampleTestId =
  | 'TEST_1'
  | 'TEST_2'
  | 'TEST_3'
  | 'TEST_4'
  | 'TEST_5'
  | 'TEST_6'
  | 'WRITTEN_GRAMMAR'
  | 'CUSTOM';

export type OptionLetter = 'A' | 'B' | 'C' | 'D';

export interface McqOptions {
  A: string;
  B: string;
  C: string;
  D: string;
}

export interface Question {
  id: string;
  source: SampleTestId;
  sourceLabel: string;
  numberLabel: string;
  type: QuestionType;
  instruction?: string; // English instruction for written exercises (kept in English)
  prompt: string; // Strictly in English, never translated
  dialogueLine?: string; // Optional second speaker line in English
  rewritePrefix?: string; // e.g., "I have" for sentence rewrite
  options?: McqOptions;
  correctOption?: OptionLetter;
  acceptedAnswers?: string[]; // For written questions (strictly English)
  displayAnswer?: string; // Canonical English answer shown for review
  isCustom?: boolean;
}

export type EmblemId = 'lion' | 'eagle' | 'wolf' | 'phoenix' | 'dragon' | 'shield';

export type MedalTier = 'bronze' | 'silver' | 'gold' | 'commander';

export interface Warrior {
  id: string;
  name: string;
  emblem: EmblemId;
  score: number;
  streak: number;
  maxStreak: number;
  totalCorrect: number;
  totalAnswered: number;
  roundStats: Record<number, { correct: number; total: number; score: number }>;
  medals: MedalTier[];
}

export type GameMode = 'versus' | 'solo';

export type Round3Format = 'mcq' | 'written' | 'mixed';

export interface ArenaConfig {
  mode: GameMode;
  selectedSources: SampleTestId[];
  questionsPerWarriorPerRound: number;
  secondsPerQuestion: number; // 0 = unlimited
  round3Format: Round3Format;
}

export type AppTab = 'arena' | 'bank' | 'medals' | 'rules';

export type BattlePhase =
  | 'SETUP'
  | 'ROUND_INTRO'
  | 'PLAYING'
  | 'ROUND_SUMMARY'
  | 'FINAL_PODIUM';

export interface WrongAnswerRecord {
  round: number;
  warriorName: string;
  question: Question;
  submittedAnswer: string;
  correctAnswer: string;
}

export interface MatchRecord {
  id: string;
  playedAt: string;
  mode: GameMode;
  leaderName: string;
  leaderEmblem: EmblemId;
  leaderScore: number;
  totalWarriors: number;
  sourcesUsed: string[];
  warriors: Array<{
    name: string;
    emblem: EmblemId;
    score: number;
    medals: MedalTier[];
    accuracy: number;
  }>;
}
