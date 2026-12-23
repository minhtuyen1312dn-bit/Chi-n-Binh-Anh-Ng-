import { TESTS_1_TO_3 } from './tests1to3';
import { TESTS_4_TO_6 } from './tests4to6';
import { WRITTEN_GRAMMAR_QUESTIONS } from './writtenGrammar';
import { MedalTier, Question, Round3Format, SampleTestId } from '../types/game';

export const BUILT_IN_QUESTIONS: Question[] = [
  ...TESTS_1_TO_3,
  ...TESTS_4_TO_6,
  ...WRITTEN_GRAMMAR_QUESTIONS,
];

export interface SourceInfo {
  id: SampleTestId;
  label: string;
  shortDesc: string;
  type: 'mcq' | 'written' | 'mixed';
}

export const SAMPLE_SOURCES: SourceInfo[] = [
  { id: 'TEST_1', label: 'Test 1', shortDesc: '30 câu trắc nghiệm ENG201', type: 'mcq' },
  { id: 'TEST_2', label: 'Test 2', shortDesc: '30 câu trắc nghiệm ENG201', type: 'mcq' },
  { id: 'TEST_3', label: 'Test 3', shortDesc: '30 câu trắc nghiệm ENG201', type: 'mcq' },
  { id: 'TEST_4', label: 'Test 4', shortDesc: '30 câu trắc nghiệm ENG201', type: 'mcq' },
  { id: 'TEST_5', label: 'Test 5', shortDesc: '30 câu trắc nghiệm ENG201', type: 'mcq' },
  { id: 'TEST_6', label: 'Test 6', shortDesc: '30 câu trắc nghiệm ENG201', type: 'mcq' },
  {
    id: 'WRITTEN_GRAMMAR',
    label: 'Tự luận Ngữ pháp',
    shortDesc: '15 câu chia động từ & viết lại câu',
    type: 'written',
  },
];

export interface RoundSpec {
  round: 1 | 2 | 3;
  name: string;
  subtitle: string;
  medal: MedalTier;
  medalName: string;
  basePoints: number;
  passRatio: number; // minimum accuracy to earn round medal
}

export const ROUND_SPECS: RoundSpec[] = [
  {
    round: 1,
    name: 'Vòng 1 · Khởi Trận',
    subtitle: 'Trắc nghiệm phản xạ — Củng cố nền tảng từ vựng và ngữ pháp',
    medal: 'bronze',
    medalName: 'Huy chương Đồng',
    basePoints: 100,
    passRatio: 0.6,
  },
  {
    round: 2,
    name: 'Vòng 2 · Xung Phong',
    subtitle: 'Tăng tốc thi đấu — Điểm nhân 1.5x cho mỗi đòn đánh chính xác',
    medal: 'silver',
    medalName: 'Huy chương Bạc',
    basePoints: 150,
    passRatio: 0.65,
  },
  {
    round: 3,
    name: 'Vòng 3 · Quyết Chiến Thủ Lĩnh',
    subtitle: 'Thử thách tối thượng — Điểm nhân 2x để tranh Vương miện Thủ lĩnh',
    medal: 'gold',
    medalName: 'Huy chương Vàng',
    basePoints: 200,
    passRatio: 0.7,
  },
];

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function normalizeEnglishAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[.?!]+$/g, '')
    .trim();
}

export function isWrittenAnswerCorrect(userInput: string, question: Question): boolean {
  const normalized = normalizeEnglishAnswer(userInput);
  if (!normalized || !question.acceptedAnswers?.length) return false;
  return question.acceptedAnswers.some(
    (accepted) => normalizeEnglishAnswer(accepted) === normalized
  );
}

export function buildRoundDecks(params: {
  allQuestions: Question[];
  disabledIds: Set<string>;
  selectedSources: SampleTestId[];
  totalQuestionsPerRound: number;
  round3Format: Round3Format;
}): { rounds: Record<1 | 2 | 3, Question[]>; error?: string } {
  const { allQuestions, disabledIds, selectedSources, totalQuestionsPerRound, round3Format } =
    params;

  const activePool = allQuestions.filter(
    (q) => !disabledIds.has(q.id) && selectedSources.includes(q.source)
  );

  const mcqPool = shuffleArray(activePool.filter((q) => q.type === 'mcq'));
  const writtenPool = shuffleArray(activePool.filter((q) => q.type === 'written'));

  if (activePool.length === 0) {
    return {
      rounds: { 1: [], 2: [], 3: [] },
      error: 'Chưa có câu hỏi khả dụng từ các đề đã chọn. Vui lòng chọn ít nhất một Sample Test.',
    };
  }

  // Round 1 & 2 prefer MCQ; fall back to activePool if teacher only selected Written Grammar
  const r1AndR2Needed = totalQuestionsPerRound * 2;
  const r1AndR2Source = mcqPool.length >= r1AndR2Needed ? mcqPool : shuffleArray(activePool);

  if (r1AndR2Source.length < totalQuestionsPerRound) {
    return {
      rounds: { 1: [], 2: [], 3: [] },
      error: `Số câu hỏi hiện có (${activePool.length} câu) không đủ cho ít nhất 1 vòng (${totalQuestionsPerRound} câu/vòng). Hãy chọn thêm đề hoặc giảm số câu mỗi vòng.`,
    };
  }

  const usedIds = new Set<string>();
  const takeFrom = (pool: Question[], count: number): Question[] => {
    const picked: Question[] = [];
    for (const q of pool) {
      if (picked.length >= count) break;
      if (!usedIds.has(q.id)) {
        picked.push(q);
        usedIds.add(q.id);
      }
    }
    // If pool exhausted without repeats, refill with shuffled remaining items so match never crashes
    if (picked.length < count && pool.length > 0) {
      const extra = shuffleArray(pool);
      let idx = 0;
      while (picked.length < count) {
        picked.push(extra[idx % extra.length]);
        idx++;
      }
    }
    return picked;
  };

  const round1 = takeFrom(r1AndR2Source, totalQuestionsPerRound);
  const round2 = takeFrom(r1AndR2Source, totalQuestionsPerRound);

  let round3Pool: Question[] = [];
  if (round3Format === 'written') {
    if (writtenPool.length === 0) {
      return {
        rounds: { 1: [], 2: [], 3: [] },
        error:
          'Vòng 3 đang chọn dạng Tự luận Ngữ pháp, nhưng bạn chưa tích chọn nguồn "Tự luận Ngữ pháp" (hoặc chưa có câu tự luận nào).',
      };
    }
    round3Pool = writtenPool;
  } else if (round3Format === 'mcq') {
    round3Pool = mcqPool.length > 0 ? mcqPool : activePool;
  } else {
    // mixed: prioritize written + remaining MCQ
    const halfWritten = Math.min(writtenPool.length, Math.ceil(totalQuestionsPerRound / 2));
    const pickedWritten = takeFrom(writtenPool, halfWritten);
    const pickedMcq = takeFrom(
      mcqPool.length > 0 ? mcqPool : activePool,
      totalQuestionsPerRound - pickedWritten.length
    );
    return {
      rounds: {
        1: round1,
        2: round2,
        3: shuffleArray([...pickedWritten, ...pickedMcq]),
      },
    };
  }

  const round3 = takeFrom(round3Pool, totalQuestionsPerRound);

  return {
    rounds: {
      1: round1,
      2: round2,
      3: round3,
    },
  };
}

export function getWarriorRankTitle(medals: MedalTier[], isLeader: boolean): string {
  if (isLeader || medals.includes('commander')) return 'Thủ Lĩnh Đấu Trường';
  if (medals.includes('gold')) return 'Dũng Sĩ Vàng';
  if (medals.includes('silver')) return 'Kỵ Sĩ Bạc';
  if (medals.includes('bronze')) return 'Đấu Sĩ Đồng';
  return 'Chiến Binh Tân Binh';
}
