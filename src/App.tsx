import React, { useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  AppTab,
  ArenaConfig,
  MatchRecord,
  Question,
  Warrior,
} from './types/game';
import {
  buildRoundDecks,
  BUILT_IN_QUESTIONS,
  SAMPLE_SOURCES,
} from './data/questionBank';
import {
  loadCustomQuestions,
  loadDisabledIds,
  loadMatchHistory,
  saveCustomQuestions,
  saveDisabledIds,
  saveMatchHistory,
} from './utils/storage';
import { ArenaSetup, WarriorDraft } from './components/ArenaSetup';
import { BattleArena } from './components/BattleArena';
import { QuestionBankManager } from './components/QuestionBankManager';
import { MedalsHall, RulesGuide } from './components/MedalsAndRules';

const DEFAULT_WARRIORS: WarriorDraft[] = [
  { id: 'w-default-1', name: 'Chiến binh Sư Tử', emblem: 'lion' },
  { id: 'w-default-2', name: 'Chiến binh Đại Bàng', emblem: 'eagle' },
];

const DEFAULT_CONFIG: ArenaConfig = {
  mode: 'versus',
  selectedSources: [
    'TEST_1',
    'TEST_2',
    'TEST_3',
    'TEST_4',
    'TEST_5',
    'TEST_6',
    'WRITTEN_GRAMMAR',
  ],
  questionsPerWarriorPerRound: 3,
  secondsPerQuestion: 20,
  round3Format: 'mixed',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('arena');
  const [customQuestions, setCustomQuestions] = useState<Question[]>(() =>
    loadCustomQuestions()
  );
  const [disabledIdsList, setDisabledIdsList] = useState<string[]>(() =>
    loadDisabledIds()
  );
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>(() =>
    loadMatchHistory()
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const [config, setConfig] = useState<ArenaConfig>(DEFAULT_CONFIG);
  const [warriorDrafts, setWarriorDrafts] = useState<WarriorDraft[]>(DEFAULT_WARRIORS);

  // Active battle state
  const [battleSession, setBattleSession] = useState<{
    sessionId: number;
    warriors: Warrior[];
    roundDecks: Record<1 | 2 | 3, Question[]>;
  } | null>(null);
  const [confirmExitBattle, setConfirmExitBattle] = useState<boolean>(false);

  const allQuestions = useMemo(
    () => [...BUILT_IN_QUESTIONS, ...customQuestions],
    [customQuestions]
  );

  const disabledIds = useMemo(() => new Set(disabledIdsList), [disabledIdsList]);

  const handleToggleDisabled = (id: string) => {
    setDisabledIdsList((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveDisabledIds(next);
      return next;
    });
  };

  const handleAddCustomQuestion = (q: Question) => {
    setCustomQuestions((prev) => {
      const next = [q, ...prev];
      saveCustomQuestions(next);
      return next;
    });
    if (!config.selectedSources.includes('CUSTOM')) {
      setConfig((prev) => ({
        ...prev,
        selectedSources: [...prev.selectedSources, 'CUSTOM'],
      }));
    }
  };

  const handleDeleteCustomQuestion = (id: string) => {
    setCustomQuestions((prev) => {
      const next = prev.filter((q) => q.id !== id);
      saveCustomQuestions(next);
      return next;
    });
  };

  const startBattleSession = (): string | null => {
    const activeDrafts =
      config.mode === 'solo' ? warriorDrafts.slice(0, 1) : warriorDrafts;
    const totalQuestionsPerRound =
      config.questionsPerWarriorPerRound * activeDrafts.length;

    const { rounds, error } = buildRoundDecks({
      allQuestions,
      disabledIds,
      selectedSources: config.selectedSources,
      totalQuestionsPerRound,
      round3Format: config.round3Format,
    });

    if (error) {
      return error;
    }

    const initialWarriors: Warrior[] = activeDrafts.map((d) => ({
      id: d.id,
      name: d.name.trim(),
      emblem: d.emblem,
      score: 0,
      streak: 0,
      maxStreak: 0,
      totalCorrect: 0,
      totalAnswered: 0,
      roundStats: {
        1: { correct: 0, total: 0, score: 0 },
        2: { correct: 0, total: 0, score: 0 },
        3: { correct: 0, total: 0, score: 0 },
      },
      medals: [],
    }));

    setConfirmExitBattle(false);
    setActiveTab('arena');
    setBattleSession({
      sessionId: Date.now(),
      warriors: initialWarriors,
      roundDecks: rounds,
    });
    return null;
  };

  const handleFinishMatch = (finalWarriors: Warrior[]) => {
    const ranked = [...finalWarriors].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const accA = a.totalAnswered > 0 ? a.totalCorrect / a.totalAnswered : 0;
      const accB = b.totalAnswered > 0 ? b.totalCorrect / b.totalAnswered : 0;
      return accB - accA;
    });
    const leader = ranked[0];
    if (!leader) return;

    const sourceNames = config.selectedSources.map((s) => {
      if (s === 'CUSTOM') return 'Câu tự tạo';
      return SAMPLE_SOURCES.find((src) => src.id === s)?.label ?? s;
    });

    const now = new Date();
    const formattedDate = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')} · ${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;

    const record: MatchRecord = {
      id: `match-${Date.now()}`,
      playedAt: formattedDate,
      mode: config.mode,
      leaderName: leader.name,
      leaderEmblem: leader.emblem,
      leaderScore: leader.score,
      totalWarriors: finalWarriors.length,
      sourcesUsed: sourceNames,
      warriors: ranked.map((w) => ({
        name: w.name,
        emblem: w.emblem,
        score: w.score,
        medals: w.medals,
        accuracy:
          w.totalAnswered > 0 ? Math.round((w.totalCorrect / w.totalAnswered) * 100) : 0,
      })),
    };

    setMatchHistory((prev) => {
      const next = [record, ...prev].slice(0, 20);
      saveMatchHistory(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setMatchHistory([]);
    saveMatchHistory([]);
  };

  const handleNavClick = (tab: AppTab) => {
    if (battleSession && tab !== 'arena') {
      setConfirmExitBattle(true);
      return;
    }
    setActiveTab(tab);
  };

  const handleTopCta = () => {
    if (battleSession) {
      setConfirmExitBattle(true);
    } else {
      setActiveTab('arena');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('arena')}
            className="font-display text-lg font-extrabold tracking-tight text-[#14213D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Chiến Binh Anh Ngữ
          </button>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {(
              [
                { id: 'arena', label: 'Đấu trường' },
                { id: 'bank', label: 'Ngân hàng đề' },
                { id: 'medals', label: 'Bảng huy chương' },
                { id: 'rules', label: 'Luật thi đấu' },
              ] as Array<{ id: AppTab; label: string }>
            ).map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#14213D] text-[#14213D] font-semibold'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleTopCta}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                battleSession
                  ? 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-300'
                  : 'bg-[#14213D] text-white hover:bg-[#1E2F54]'
              }`}
            >
              {battleSession ? 'Rời trận đấu' : 'Thiết lập trận'}
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <nav
          aria-label="Điều hướng di động"
          className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto bg-white"
        >
          {(
            [
              { id: 'arena', label: 'Đấu trường' },
              { id: 'bank', label: 'Ngân hàng đề' },
              { id: 'medals', label: 'Huy chương' },
              { id: 'rules', label: 'Luật chơi' },
            ] as Array<{ id: AppTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id
                  ? 'bg-[#14213D] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Mid-match Exit Confirmation Banner (avoids window.confirm) */}
      {confirmExitBattle && battleSession && (
        <div className="bg-amber-50 border-b border-amber-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-amber-950 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              Trận đấu đang diễn ra. Nếu rời khỏi bây giờ, điểm số của trận hiện tại sẽ không được
              lưu.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmExitBattle(false)}
                className="px-3.5 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
              >
                Tiếp tục thi đấu
              </button>
              <button
                type="button"
                onClick={() => {
                  setBattleSession(null);
                  setConfirmExitBattle(false);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                Xác nhận rời trận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        {activeTab === 'arena' &&
          (battleSession ? (
            <BattleArena
              key={battleSession.sessionId}
              config={config}
              initialWarriors={battleSession.warriors}
              roundDecks={battleSession.roundDecks}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
              onFinishMatch={handleFinishMatch}
              onRestartSameSetup={() => {
                startBattleSession();
              }}
              onBackToSetup={() => {
                setBattleSession(null);
                setConfirmExitBattle(false);
              }}
            />
          ) : (
            <ArenaSetup
              allQuestions={allQuestions}
              disabledIds={disabledIds}
              config={config}
              warriors={warriorDrafts}
              onChangeConfig={setConfig}
              onChangeWarriors={setWarriorDrafts}
              onStartBattle={startBattleSession}
            />
          ))}

        {activeTab === 'bank' && (
          <QuestionBankManager
            allQuestions={allQuestions}
            disabledIds={disabledIds}
            onToggleDisabled={handleToggleDisabled}
            onAddCustomQuestion={handleAddCustomQuestion}
            onDeleteCustomQuestion={handleDeleteCustomQuestion}
          />
        )}

        {activeTab === 'medals' && (
          <MedalsHall history={matchHistory} onClearHistory={handleClearHistory} />
        )}

        {activeTab === 'rules' && (
          <RulesGuide
            onGoToArena={() => {
              setActiveTab('arena');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Chiến Binh Anh Ngữ · Công cụ ôn tập từ Sample Test ENG201 (Test 1–6 &amp; Tự luận Ngữ pháp)</span>
          <span>Hoạt động ngoại tuyến trên trình duyệt · Không yêu cầu đăng nhập</span>
        </div>
      </footer>
    </div>
  );
}
