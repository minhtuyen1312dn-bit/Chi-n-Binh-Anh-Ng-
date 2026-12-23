import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  ArenaConfig,
  BattlePhase,
  OptionLetter,
  Question,
  Warrior,
  WrongAnswerRecord,
} from '../types/game';
import {
  getWarriorRankTitle,
  isWrittenAnswerCorrect,
  ROUND_SPECS,
} from '../data/questionBank';
import { MEDAL_META, MedalIcon, WarriorEmblem } from './WarriorEmblem';
import { soundFx } from '../utils/sound';

interface BattleArenaProps {
  config: ArenaConfig;
  initialWarriors: Warrior[];
  roundDecks: Record<1 | 2 | 3, Question[]>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onFinishMatch: (finalWarriors: Warrior[]) => void;
  onRestartSameSetup: () => void;
  onBackToSetup: () => void;
}

interface TurnFeedback {
  status: 'correct' | 'wrong' | 'timeout';
  submittedText: string;
  correctText: string;
  pointsAwarded: number;
  speedBonus: number;
  streakBonus: number;
}

export function BattleArena({
  config,
  initialWarriors,
  roundDecks,
  soundEnabled,
  onToggleSound,
  onFinishMatch,
  onRestartSameSetup,
  onBackToSetup,
}: BattleArenaProps) {
  const [phase, setPhase] = useState<BattlePhase>('ROUND_INTRO');
  const [currentRound, setCurrentRound] = useState<1 | 2 | 3>(1);
  const [warriors, setWarriors] = useState<Warrior[]>(initialWarriors);
  const [turnIndex, setTurnIndex] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(config.secondsPerQuestion);
  const [writtenInput, setWrittenInput] = useState<string>('');
  const [inputError, setInputError] = useState<string>('');
  const [selectedOption, setSelectedOption] = useState<OptionLetter | null>(null);
  const [feedback, setFeedback] = useState<TurnFeedback | null>(null);
  const [wrongAnswers, setWrongAnswers] = useState<WrongAnswerRecord[]>([]);
  const [showWrongReview, setShowWrongReview] = useState<boolean>(false);

  const writtenInputRef = useRef<HTMLInputElement | null>(null);
  const recordedMatchRef = useRef<boolean>(false);

  const currentRoundSpec = ROUND_SPECS[currentRound - 1];
  const currentDeck = roundDecks[currentRound];
  const currentQuestion = currentDeck[turnIndex];
  const activeWarriorIndex = turnIndex % warriors.length;
  const activeWarrior = warriors[activeWarriorIndex];

  const sortedWarriors = useMemo(() => {
    return [...warriors].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const accA = a.totalAnswered > 0 ? a.totalCorrect / a.totalAnswered : 0;
      const accB = b.totalAnswered > 0 ? b.totalCorrect / b.totalAnswered : 0;
      if (accB !== accA) return accB - accA;
      return b.maxStreak - a.maxStreak;
    });
  }, [warriors]);

  // Focus written input automatically on written turns
  useEffect(() => {
    if (phase === 'PLAYING' && currentQuestion?.type === 'written' && !feedback) {
      writtenInputRef.current?.focus();
    }
  }, [phase, turnIndex, currentRound, currentQuestion?.type, feedback]);

  // Countdown timer
  useEffect(() => {
    if (phase !== 'PLAYING' || feedback !== null || config.secondsPerQuestion <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        if (prev <= 6) {
          soundFx.tick(soundEnabled);
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, feedback, config.secondsPerQuestion, turnIndex, currentRound, soundEnabled]);

  // Trigger timeout handler when timeLeft hits 0
  useEffect(() => {
    if (
      phase === 'PLAYING' &&
      feedback === null &&
      config.secondsPerQuestion > 0 &&
      timeLeft === 0 &&
      currentQuestion
    ) {
      evaluateAnswer({ isTimeout: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase, feedback]);

  // Keyboard shortcuts during MCQ play and after feedback
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (feedback) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleNextTurn();
        }
        return;
      }

      if (currentQuestion?.type === 'mcq') {
        const key = e.key.toUpperCase();
        const map: Record<string, OptionLetter> = {
          A: 'A',
          B: 'B',
          C: 'C',
          D: 'D',
          '1': 'A',
          '2': 'B',
          '3': 'C',
          '4': 'D',
        };
        if (map[key]) {
          e.preventDefault();
          handleSelectMcq(map[key]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, feedback, currentQuestion, turnIndex, currentRound, timeLeft]);

  const evaluateAnswer = (opts: {
    option?: OptionLetter;
    written?: string;
    isTimeout?: boolean;
  }) => {
    if (!currentQuestion || feedback) return;

    let isCorrect = false;
    let submittedText = '';
    const correctText =
      currentQuestion.displayAnswer ??
      (currentQuestion.type === 'mcq' && currentQuestion.correctOption && currentQuestion.options
        ? `${currentQuestion.correctOption}. ${currentQuestion.options[currentQuestion.correctOption]}`
        : currentQuestion.acceptedAnswers?.[0] ?? '');

    if (opts.isTimeout) {
      isCorrect = false;
      submittedText = '(Hết thời gian)';
    } else if (currentQuestion.type === 'mcq' && opts.option) {
      setSelectedOption(opts.option);
      isCorrect = opts.option === currentQuestion.correctOption;
      submittedText = `${opts.option}. ${currentQuestion.options?.[opts.option] ?? ''}`;
    } else if (currentQuestion.type === 'written' && typeof opts.written === 'string') {
      isCorrect = isWrittenAnswerCorrect(opts.written, currentQuestion);
      submittedText = opts.written.trim();
    }

    const base = currentRoundSpec.basePoints;
    const nextStreak = isCorrect ? activeWarrior.streak + 1 : 0;
    const streakBonus = isCorrect && nextStreak >= 2 ? (nextStreak - 1) * 25 : 0;
    const speedBonus =
      isCorrect && config.secondsPerQuestion > 0
        ? Math.round((timeLeft / config.secondsPerQuestion) * 40)
        : 0;
    const pointsAwarded = isCorrect ? base + streakBonus + speedBonus : 0;

    if (isCorrect) {
      soundFx.correct(soundEnabled);
    } else {
      soundFx.wrong(soundEnabled);
      setWrongAnswers((prev) => [
        ...prev,
        {
          round: currentRound,
          warriorName: activeWarrior.name,
          question: currentQuestion,
          submittedAnswer: submittedText,
          correctAnswer: correctText,
        },
      ]);
    }

    setWarriors((prev) =>
      prev.map((w, idx) => {
        if (idx !== activeWarriorIndex) return w;
        const rStat = w.roundStats[currentRound] ?? { correct: 0, total: 0, score: 0 };
        return {
          ...w,
          score: w.score + pointsAwarded,
          streak: nextStreak,
          maxStreak: Math.max(w.maxStreak, nextStreak),
          totalCorrect: w.totalCorrect + (isCorrect ? 1 : 0),
          totalAnswered: w.totalAnswered + 1,
          roundStats: {
            ...w.roundStats,
            [currentRound]: {
              correct: rStat.correct + (isCorrect ? 1 : 0),
              total: rStat.total + 1,
              score: rStat.score + pointsAwarded,
            },
          },
        };
      })
    );

    setFeedback({
      status: opts.isTimeout ? 'timeout' : isCorrect ? 'correct' : 'wrong',
      submittedText,
      correctText,
      pointsAwarded,
      speedBonus,
      streakBonus,
    });
  };

  const handleSelectMcq = (option: OptionLetter) => {
    if (feedback) return;
    evaluateAnswer({ option });
  };

  const handleSubmitWritten = (e: React.FormEvent) => {
    e.preventDefault();
    if (feedback) return;

    const trimmed = writtenInput.trim();
    if (!trimmed) {
      setInputError('Vui lòng nhập đáp án tiếng Anh trước khi xác nhận.');
      soundFx.wrong(soundEnabled);
      return;
    }
    if (!/[a-zA-Z0-9]/.test(trimmed)) {
      setInputError('Đáp án không hợp lệ. Vui lòng nhập từ hoặc cụm từ tiếng Anh.');
      soundFx.wrong(soundEnabled);
      return;
    }
    if (/[^a-zA-Z0-9\s'’.,?!-]/.test(trimmed)) {
      setInputError(
        'Đáp án chứa ký tự đặc biệt hoặc dấu tiếng Việt. Vui lòng chỉ nhập nội dung tiếng Anh.'
      );
      soundFx.wrong(soundEnabled);
      return;
    }

    setInputError('');
    evaluateAnswer({ written: trimmed });
  };

  const handleStartRound = () => {
    setTurnIndex(0);
    setSelectedOption(null);
    setWrittenInput('');
    setInputError('');
    setFeedback(null);
    setTimeLeft(config.secondsPerQuestion);
    setPhase('PLAYING');
  };

  const handleNextTurn = () => {
    const nextIndex = turnIndex + 1;
    if (nextIndex < currentDeck.length) {
      setTurnIndex(nextIndex);
      setSelectedOption(null);
      setWrittenInput('');
      setInputError('');
      setFeedback(null);
      setTimeLeft(config.secondsPerQuestion);
    } else {
      // Award round medal to qualifying warriors
      const roundMedal = currentRoundSpec.medal;
      const passRatio = currentRoundSpec.passRatio;
      let someoneEarned = false;

      const updatedWarriors = warriors.map((w) => {
        const stat = w.roundStats[currentRound] ?? { correct: 0, total: 0, score: 0 };
        const ratio = stat.total > 0 ? stat.correct / stat.total : 0;
        const qualified = ratio >= passRatio;
        if (qualified) someoneEarned = true;
        const nextMedals =
          qualified && !w.medals.includes(roundMedal)
            ? [...w.medals, roundMedal]
            : w.medals;
        return { ...w, medals: nextMedals };
      });

      setWarriors(updatedWarriors);
      if (someoneEarned) {
        soundFx.medal(soundEnabled);
      }
      setPhase('ROUND_SUMMARY');
    }
  };

  const handleProceedAfterSummary = () => {
    if (currentRound < 3) {
      setCurrentRound((prev) => (prev + 1) as 1 | 2 | 3);
      setPhase('ROUND_INTRO');
    } else {
      // Crown the Commander / Leader!
      const ranked = [...warriors].sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        const accA = a.totalAnswered > 0 ? a.totalCorrect / a.totalAnswered : 0;
        const accB = b.totalAnswered > 0 ? b.totalCorrect / b.totalAnswered : 0;
        if (accB !== accA) return accB - accA;
        return b.maxStreak - a.maxStreak;
      });
      const topScore = ranked[0]?.score ?? 0;

      const finalWarriors = warriors.map((w) => {
        const isLeader =
          config.mode === 'solo'
            ? w.medals.length >= 2 || (w.totalAnswered > 0 && w.totalCorrect / w.totalAnswered >= 0.65)
            : w.score === topScore && topScore > 0;
        return {
          ...w,
          medals:
            isLeader && !w.medals.includes('commander')
              ? [...w.medals, 'commander' as const]
              : w.medals,
        };
      });

      setWarriors(finalWarriors);
      soundFx.fanfare(soundEnabled);
      if (!recordedMatchRef.current) {
        recordedMatchRef.current = true;
        onFinishMatch(finalWarriors);
      }
      setPhase('FINAL_PODIUM');
    }
  };

  // ==================== VIEW 1: ROUND INTRO ====================
  if (phase === 'ROUND_INTRO') {
    const r3Label =
      config.round3Format === 'written'
        ? 'Tự luận Ngữ pháp (Phần III)'
        : config.round3Format === 'mixed'
          ? 'Kết hợp Trắc nghiệm & Tự luận'
          : 'Trắc nghiệm tổng hợp';

    return (
      <div className="max-w-3xl mx-auto py-4 animate-settle">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="bg-[#14213D] text-white px-6 py-8 md:px-10 text-center">
            <p className="text-xs font-medium text-amber-300 tracking-wide mb-2">
              Hành trình chinh phục Thủ Lĩnh · Vòng {currentRound} / 3
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-balance">
              {currentRoundSpec.name}
            </h1>
            <p className="text-slate-200 text-sm md:text-base mt-2 max-w-xl mx-auto">
              {currentRoundSpec.subtitle}
            </p>
          </div>

          <div className="p-6 md:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 p-5 rounded-lg bg-slate-50 border border-slate-200">
              <MedalIcon tier={currentRoundSpec.medal} size={64} className="shrink-0 animate-badge-pop" />
              <div className="text-center sm:text-left">
                <p className="text-xs font-semibold text-slate-500">Mục tiêu vòng đấu</p>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  {currentRoundSpec.medalName}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Chiến binh đạt từ{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {Math.round(currentRoundSpec.passRatio * 100)}%
                  </strong>{' '}
                  số câu đúng trở lên trong vòng này sẽ được trao {currentRoundSpec.medalName}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
              <div className="p-4 rounded-lg border border-slate-200">
                <p className="text-xs text-slate-500">Điểm mỗi câu đúng</p>
                <p className="text-xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
                  +{currentRoundSpec.basePoints}
                </p>
              </div>
              <div className="p-4 rounded-lg border border-slate-200">
                <p className="text-xs text-slate-500">Tổng số câu vòng này</p>
                <p className="text-xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
                  {currentDeck.length} câu
                </p>
              </div>
              <div className="p-4 rounded-lg border border-slate-200">
                <p className="text-xs text-slate-500">Dạng câu hỏi</p>
                <p className="text-sm font-bold text-slate-900 mt-2">
                  {currentRound === 3 ? r3Label : 'Trắc nghiệm Sample Test'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onBackToSetup}
                className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Hủy và về thiết lập
              </button>
              <button
                type="button"
                onClick={handleStartRound}
                className="px-6 py-3 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                Vào trận Vòng {currentRound}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== VIEW 2: ROUND SUMMARY ====================
  if (phase === 'ROUND_SUMMARY') {
    const medalTier = currentRoundSpec.medal;
    const passRatio = currentRoundSpec.passRatio;

    return (
      <div className="max-w-4xl mx-auto py-4 space-y-6 animate-settle">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="bg-[#14213D] text-white px-6 py-6 md:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-amber-300">
                Tổng kết {currentRoundSpec.name}
              </p>
              <h1 className="text-2xl font-bold mt-1">
                Kết quả trao {currentRoundSpec.medalName}
              </h1>
            </div>
            <MedalIcon tier={medalTier} size={56} className="animate-badge-pop shrink-0" />
          </div>

          <div className="p-6 md:p-8 space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">Hạng</th>
                    <th className="py-3 px-3">Chiến binh</th>
                    <th className="py-3 px-3 text-right">Đúng vòng {currentRound}</th>
                    <th className="py-3 px-3 text-right">Điểm vòng này</th>
                    <th className="py-3 px-3 text-right">Tổng điểm</th>
                    <th className="py-3 pl-3">Huy chương vòng {currentRound}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {sortedWarriors.map((w, idx) => {
                    const rStat = w.roundStats[currentRound] ?? { correct: 0, total: 0, score: 0 };
                    const ratio = rStat.total > 0 ? rStat.correct / rStat.total : 0;
                    const pct = Math.round(ratio * 100);
                    const earned = ratio >= passRatio;
                    return (
                      <tr key={w.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4 font-mono font-bold text-slate-500 tabular-nums">
                          #{idx + 1}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <WarriorEmblem emblem={w.emblem} size={32} />
                            <span className="font-semibold text-slate-900">{w.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {rStat.correct}/{rStat.total} ({pct}%)
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                          +{rStat.score}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {w.score}
                        </td>
                        <td className="py-3.5 pl-3">
                          {earned ? (
                            <div className="inline-flex items-center gap-2 text-emerald-800 font-semibold text-xs">
                              <MedalIcon tier={medalTier} size={26} />
                              <span>Đạt {MEDAL_META[medalTier].shortName}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">
                              Chưa đạt chuẩn {Math.round(passRatio * 100)}%
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-end pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleProceedAfterSummary}
                className="px-6 py-3 rounded-lg bg-[#14213D] hover:bg-[#1E2F54] text-white font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {currentRound < 3 ? `Tiến vào Vòng ${currentRound + 1}` : 'Lễ đăng quang Thủ Lĩnh'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== VIEW 3: FINAL PODIUM ====================
  if (phase === 'FINAL_PODIUM') {
    const champion = sortedWarriors[0];
    const championAccuracy =
      champion && champion.totalAnswered > 0
        ? Math.round((champion.totalCorrect / champion.totalAnswered) * 100)
        : 0;
    const championEarnedCrown = champion?.medals.includes('commander');

    return (
      <div className="max-w-5xl mx-auto py-4 space-y-6 animate-settle">
        {/* Champion Banner */}
        <section className="bg-[#14213D] text-white rounded-xl border border-[#1E2F54] p-8 text-center">
          <div className="flex justify-center mb-4">
            <MedalIcon tier="commander" size={76} className="animate-badge-pop" />
          </div>
          <p className="text-xs font-semibold text-amber-300 tracking-wide">
            Kết thúc 3 vòng Đấu Trường Chiến Binh ENG201
          </p>
          <h1 className="text-3xl md:text-4xl font-bold mt-2 text-balance">
            {championEarnedCrown
              ? `Vinh danh Thủ Lĩnh: ${champion.name}`
              : `Hoàn thành thử thách: ${champion?.name ?? ''}`}
          </h1>
          <p className="text-slate-200 text-sm md:text-base mt-2">
            {championEarnedCrown
              ? `Tổng điểm ${champion.score} · Tỷ lệ chính xác ${championAccuracy}% · Chuỗi thắng dài nhất ${champion.maxStreak} câu`
              : `Tổng điểm ${champion?.score ?? 0} · Tỷ lệ chính xác ${championAccuracy}% — Hãy luyện thêm để chạm mốc Thủ Lĩnh!`}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={onRestartSameSetup}
              className="px-5 py-2.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Thi đấu lại (bộ đề mới)
            </button>
            <button
              type="button"
              onClick={onBackToSetup}
              className="px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Thiết lập trận đấu mới
            </button>
          </div>
        </section>

        {/* Full Standings Table */}
        <section className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            Bảng tổng sắp Chiến Binh &amp; Bộ sưu tập Huy chương
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-3">Hạng</th>
                  <th className="py-3 px-3">Chiến binh</th>
                  <th className="py-3 px-3">Danh hiệu đạt được</th>
                  <th className="py-3 px-3 text-right">Chính xác</th>
                  <th className="py-3 px-3 text-right">Tổng điểm</th>
                  <th className="py-3 pl-3">Huy chương</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedWarriors.map((w, idx) => {
                  const acc =
                    w.totalAnswered > 0
                      ? Math.round((w.totalCorrect / w.totalAnswered) * 100)
                      : 0;
                  const isLeader = w.medals.includes('commander');
                  return (
                    <tr
                      key={w.id}
                      className={idx === 0 ? 'bg-amber-50/40' : 'hover:bg-slate-50/70'}
                    >
                      <td className="py-3.5 pr-3 font-mono font-bold text-slate-700 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <WarriorEmblem emblem={w.emblem} size={34} />
                          <div>
                            <span className="font-bold text-slate-900">{w.name}</span>
                            {isLeader && (
                              <span className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                                <Crown className="w-3.5 h-3.5" />
                                Thủ Lĩnh
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700 font-medium">
                        {getWarriorRankTitle(w.medals, isLeader)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {w.totalCorrect}/{w.totalAnswered} ({acc}%)
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                        {w.score}
                      </td>
                      <td className="py-3.5 pl-3">
                        <div className="flex items-center gap-1.5">
                          {(['bronze', 'silver', 'gold', 'commander'] as const).map((tier) => (
                            <MedalIcon
                              key={tier}
                              tier={tier}
                              size={26}
                              locked={!w.medals.includes(tier)}
                            />
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Missed Questions Review (strictly keeping English untranslated) */}
        <section className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Ôn tập lại các câu trả lời chưa chính xác ({wrongAnswers.length} câu)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Giữ nguyên câu hỏi và đáp án tiếng Anh gốc từ Sample Test để học sinh củng cố kiến thức.
              </p>
            </div>
            {wrongAnswers.length > 0 && (
              <button
                type="button"
                onClick={() => setShowWrongReview((prev) => !prev)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {showWrongReview ? 'Thu gọn danh sách' : 'Xem chi tiết câu sai'}
              </button>
            )}
          </div>

          {wrongAnswers.length === 0 ? (
            <p className="text-sm text-emerald-700 font-medium mt-4 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Xuất sắc! Không có câu trả lời sai nào trong toàn bộ trận đấu.
            </p>
          ) : (
            showWrongReview && (
              <div className="mt-5 divide-y divide-slate-200">
                {wrongAnswers.map((item, idx) => (
                  <div key={`${item.question.id}-${idx}`} className="py-4 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">Vòng {item.round}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.warriorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.question.sourceLabel} · {item.question.numberLabel}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">{item.question.prompt}</p>
                    {item.question.dialogueLine && (
                      <p className="text-sm font-medium text-slate-900">
                        {item.question.dialogueLine}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 text-xs">
                      <span className="text-red-700">
                        Đã chọn/nhập: <strong>{item.submittedAnswer}</strong>
                      </span>
                      <span className="text-emerald-800">
                        Đáp án đúng: <strong>{item.correctAnswer}</strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </section>
      </div>
    );
  }

  // ==================== VIEW 4: ACTIVE PLAYING STAGE ====================
  if (!currentQuestion || !activeWarrior) return null;

  const isLowTime = config.secondsPerQuestion > 0 && timeLeft <= 5 && !feedback;

  return (
    <div className="space-y-5 animate-settle">
      {/* Top Arena HUD Strip */}
      <div className="bg-white rounded-xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="font-bold text-[#14213D]">{currentRoundSpec.name}</span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-600 tabular-nums">
            Câu {turnIndex + 1} / {currentDeck.length}
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-600">
            Mục tiêu: <strong className="text-slate-900">{currentRoundSpec.medalName}</strong>
          </span>
        </div>

        <div className="flex items-center gap-4">
          {config.secondsPerQuestion > 0 ? (
            <div
              className={`inline-flex items-center gap-2 font-mono text-sm font-bold tabular-nums px-3 py-1.5 rounded-lg border ${
                isLowTime
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-slate-200 bg-slate-50 text-slate-800'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>
                {isLowTime ? 'Sắp hết giờ: ' : 'Còn lại: '}
                {timeLeft}s
              </span>
            </div>
          ) : (
            <span className="text-xs font-medium text-slate-500">Thời gian: Không giới hạn</span>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {soundEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}
          </button>
        </div>
      </div>

      {/* Main 2-Zone Battle Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT STAGE: Question & Answer Interaction (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Active Warrior Turn Header */}
          <div className="bg-[#14213D] text-white rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <WarriorEmblem emblem={activeWarrior.emblem} size={42} />
              <div>
                <p className="text-xs text-amber-300 font-medium">Lượt thi đấu hiện tại</p>
                <p className="text-lg font-bold leading-tight">{activeWarrior.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-5 text-sm">
              <div className="text-right">
                <p className="text-[11px] text-slate-300">Điểm hiện tại</p>
                <p className="font-mono font-bold text-base tabular-nums">{activeWarrior.score}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-slate-300">Chuỗi đúng</p>
                <p className="font-mono font-bold text-base tabular-nums inline-flex items-center gap-1 text-amber-300">
                  <Flame className="w-4 h-4" />
                  {activeWarrior.streak}
                </p>
              </div>
            </div>
          </div>

          {/* Question Card (English Content Strictly Untranslated) */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 md:p-8 space-y-6">
            {/* Clean Unboxed Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">{currentQuestion.sourceLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{currentQuestion.numberLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{currentQuestion.type === 'mcq' ? 'Trắc nghiệm' : 'Tự luận Ngữ pháp'}</span>
              </div>
              <span className="font-mono tabular-nums text-slate-600">
                +{currentRoundSpec.basePoints} điểm cơ bản
              </span>
            </div>

            {/* English Prompt */}
            <div className="space-y-3">
              {currentQuestion.instruction && (
                <p className="text-sm italic text-slate-600 font-medium">
                  {currentQuestion.instruction}
                </p>
              )}
              <p className="text-xl md:text-[22px] font-semibold text-slate-900 leading-relaxed">
                {currentQuestion.prompt}
              </p>
              {currentQuestion.dialogueLine && (
                <p className="text-xl md:text-[22px] font-semibold text-slate-900 leading-relaxed">
                  {currentQuestion.dialogueLine}
                </p>
              )}
            </div>

            {/* MCQ Options */}
            {currentQuestion.type === 'mcq' && currentQuestion.options && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {(['A', 'B', 'C', 'D'] as OptionLetter[]).map((letter) => {
                  const text = currentQuestion.options![letter];
                  const isCorrectOpt = letter === currentQuestion.correctOption;
                  const isPicked = letter === selectedOption;

                  let cardClasses =
                    'border-slate-200 bg-white hover:border-[#14213D] hover:bg-slate-50 text-slate-900';
                  let letterClasses = 'bg-slate-100 text-slate-700 border-slate-200';

                  if (feedback) {
                    if (isCorrectOpt) {
                      cardClasses =
                        'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600';
                      letterClasses = 'bg-emerald-600 text-white border-emerald-600';
                    } else if (isPicked && !isCorrectOpt) {
                      cardClasses =
                        'border-red-500 bg-red-50 text-red-950 ring-1 ring-red-500';
                      letterClasses = 'bg-red-600 text-white border-red-600';
                    } else {
                      cardClasses = 'border-slate-200 bg-slate-50/50 text-slate-400';
                      letterClasses = 'bg-slate-100 text-slate-400 border-slate-200';
                    }
                  }

                  return (
                    <button
                      key={letter}
                      type="button"
                      disabled={feedback !== null}
                      onClick={() => handleSelectMcq(letter)}
                      className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 min-h-[60px] ${
                        feedback ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                      } ${cardClasses}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-md border text-xs font-bold font-mono flex items-center justify-center shrink-0 mt-0.5 ${letterClasses}`}
                      >
                        {letter}
                      </span>
                      <span className="text-base font-medium leading-snug">{text}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Written Exercise Input */}
            {currentQuestion.type === 'written' && (
              <form onSubmit={handleSubmitWritten} className="space-y-3 pt-1">
                <label
                  htmlFor="written-answer-input"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Nhập đáp án tiếng Anh của bạn:
                </label>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  {currentQuestion.rewritePrefix && (
                    <span className="px-3.5 py-3 rounded-lg bg-slate-100 border border-slate-200 text-base font-semibold text-slate-900 whitespace-nowrap">
                      {currentQuestion.rewritePrefix}
                    </span>
                  )}
                  <input
                    ref={writtenInputRef}
                    id="written-answer-input"
                    type="text"
                    disabled={feedback !== null}
                    value={writtenInput}
                    onChange={(e) => {
                      setWrittenInput(e.target.value);
                      if (inputError) setInputError('');
                    }}
                    placeholder={
                      currentQuestion.rewritePrefix
                        ? 'Nhập phần tiếp theo của câu tiếng Anh...'
                        : 'Nhập dạng đúng của động từ / từ cần điền...'
                    }
                    className={`flex-1 px-4 py-3 rounded-lg border text-base font-medium focus:outline-none focus:ring-2 transition-colors disabled:bg-slate-100 ${
                      inputError
                        ? 'border-red-400 bg-red-50/40 text-red-950 focus:ring-red-200'
                        : 'border-slate-300 bg-white text-slate-900 focus:border-[#14213D] focus:ring-[#14213D]/15'
                    }`}
                  />
                  {!feedback && (
                    <button
                      type="submit"
                      className="px-5 py-3 rounded-lg bg-[#14213D] hover:bg-[#1E2F54] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      Chốt đáp án
                    </button>
                  )}
                </div>

                {inputError && (
                  <p
                    role="alert"
                    className="text-sm font-medium text-red-700 flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 animate-shake"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {inputError}
                  </p>
                )}
              </form>
            )}

            {/* Answer Feedback Panel */}
            {feedback && (
              <div
                className={`p-5 rounded-xl border space-y-3 animate-settle ${
                  feedback.status === 'correct'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-red-50 border-red-200 text-red-950'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {feedback.status === 'correct' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-base font-bold">
                        {feedback.status === 'correct' &&
                          `Chính xác! +${feedback.pointsAwarded} điểm`}
                        {feedback.status === 'wrong' && 'Chưa chính xác!'}
                        {feedback.status === 'timeout' && 'Hết thời gian trả lời!'}
                      </p>
                      {feedback.status === 'correct' &&
                        (feedback.speedBonus > 0 || feedback.streakBonus > 0) && (
                          <p className="text-xs text-emerald-800 mt-0.5 tabular-nums">
                            Gồm điểm cơ bản +{currentRoundSpec.basePoints}
                            {feedback.speedBonus > 0
                              ? ` · Thưởng tốc độ +${feedback.speedBonus}`
                              : ''}
                            {feedback.streakBonus > 0
                              ? ` · Thưởng chuỗi thắng +${feedback.streakBonus}`
                              : ''}
                          </p>
                        )}
                      {feedback.status !== 'correct' && (
                        <p className="text-sm mt-1">
                          Đáp án đúng:{' '}
                          <strong className="font-semibold text-slate-900">
                            {feedback.correctText}
                          </strong>
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextTurn}
                    className="px-5 py-2.5 rounded-lg bg-[#14213D] hover:bg-[#1E2F54] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {turnIndex + 1 < currentDeck.length ? 'Câu tiếp theo' : `Tổng kết Vòng ${currentRound}`}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR: Live Warrior Standings (4 cols) */}
        <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Bảng chiến binh trực tiếp</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {warriors.length} chiến binh
            </span>
          </div>

          <div className="space-y-2.5">
            {sortedWarriors.map((w, rankIdx) => {
              const isTurn = w.id === activeWarrior.id;
              const rStat = w.roundStats[currentRound] ?? { correct: 0, total: 0, score: 0 };
              return (
                <div
                  key={w.id}
                  className={`p-3.5 rounded-lg border transition-colors ${
                    isTurn
                      ? 'border-[#14213D] bg-slate-50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono font-bold text-slate-400 w-5 tabular-nums">
                        #{rankIdx + 1}
                      </span>
                      <WarriorEmblem emblem={w.emblem} size={32} className="shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{w.name}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {isTurn ? (
                            <span className="font-semibold text-[#B45309]">Đang thi đấu</span>
                          ) : (
                            <span>Vòng {currentRound}: {rStat.correct}/{rStat.total} đúng</span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-base font-mono font-bold text-slate-900 tabular-nums">
                        {w.score}
                      </p>
                      <div className="flex items-center justify-end gap-0.5 mt-0.5">
                        {(['bronze', 'silver', 'gold'] as const).map((tier) => (
                          <MedalIcon
                            key={tier}
                            tier={tier}
                            size={18}
                            locked={!w.medals.includes(tier)}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
            <p>Phím tắt trắc nghiệm: nhấn A, B, C, D (hoặc 1–4) để chọn nhanh.</p>
            <p>Nhấn Enter sau khi có kết quả để chuyển câu tiếp theo.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
