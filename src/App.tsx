import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { AlertCircle, AlertTriangle, ChevronDown, LogOut, ShieldAlert } from 'lucide-react';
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
import { auth } from './firebase';
import {
  clearUserMatchHistory,
  deleteUserCustomQuestion,
  ensureUserProfile,
  loadUserCustomQuestions,
  loadUserMatchHistory,
  saveUserCustomQuestion,
  saveUserMatchHistory,
  updateUserDisabledQuestionIds,
} from './services/userDataService';
import { AuthGate } from './components/AuthGate';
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
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncingData, setSyncingData] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string>('');
  const [accountMenuOpen, setAccountMenuOpen] = useState<boolean>(false);
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<AppTab>('arena');
  const [customQuestions, setCustomQuestions] = useState<Question[]>([]);
  const [disabledIdsList, setDisabledIdsList] = useState<string[]>([]);
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const [config, setConfig] = useState<ArenaConfig>(DEFAULT_CONFIG);
  const [warriorDrafts, setWarriorDrafts] = useState<WarriorDraft[]>(DEFAULT_WARRIORS);

  const [battleSession, setBattleSession] = useState<{
    sessionId: number;
    warriors: Warrior[];
    roundDecks: Record<1 | 2 | 3, Question[]>;
  } | null>(null);
  const [confirmExitBattle, setConfirmExitBattle] = useState<boolean>(false);

  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAvatarFailed(false);
      setAuthReady(true);
      if (!firebaseUser) {
        setCustomQuestions([]);
        setDisabledIdsList([]);
        setMatchHistory([]);
        setBattleSession(null);
        setConfirmExitBattle(false);
        setAccountMenuOpen(false);
        setSyncError('');
      }
    });
    return unsubscribe;
  }, []);

  // Load user profile, custom questions, and match history once authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    const loadAllUserData = async () => {
      setSyncingData(true);
      setSyncError('');
      try {
        const disabledIdsFromServer = await ensureUserProfile(user);
        const [questions, history] = await Promise.all([
          loadUserCustomQuestions(user.uid),
          loadUserMatchHistory(user.uid),
        ]);
        if (cancelled) return;
        setDisabledIdsList(disabledIdsFromServer);
        setCustomQuestions(questions);
        setMatchHistory(history);
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Quota exceeded')) {
          setSyncError(
            'Đã vượt hạn mức dữ liệu miễn phí trong ngày. Hạn mức sẽ tự động khôi phục vào ngày hôm sau.'
          );
        } else {
          setSyncError(
            'Không thể tải đầy đủ dữ liệu từ máy chủ. Bạn vẫn có thể sử dụng bộ 195 câu hỏi Sample Test sẵn có.'
          );
        }
      } finally {
        if (!cancelled) setSyncingData(false);
      }
    };

    void loadAllUserData();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Close account dropdown on outside click
  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [accountMenuOpen]);

  const allQuestions = useMemo(
    () => [...BUILT_IN_QUESTIONS, ...customQuestions],
    [customQuestions]
  );

  const disabledIds = useMemo(() => new Set(disabledIdsList), [disabledIdsList]);

  // Gate the entire application behind Google/Gmail Sign-In
  if (!authReady || !user) {
    return <AuthGate loading={!authReady} />;
  }

  const handleToggleDisabled = (id: string) => {
    const next = disabledIdsList.includes(id)
      ? disabledIdsList.filter((item) => item !== id)
      : [...disabledIdsList, id];
    setDisabledIdsList(next);
    void updateUserDisabledQuestionIds(user.uid, next).catch(() => {
      setSyncError('Không thể lưu trạng thái bật/tắt câu hỏi lên tài khoản Gmail.');
    });
  };

  const handleAddCustomQuestion = (q: Question) => {
    setCustomQuestions((prev) => [q, ...prev]);
    if (!config.selectedSources.includes('CUSTOM')) {
      setConfig((prev) => ({
        ...prev,
        selectedSources: [...prev.selectedSources, 'CUSTOM'],
      }));
    }
    void saveUserCustomQuestion(user.uid, q).catch(() => {
      setSyncError('Không thể đồng bộ câu hỏi vừa tạo lên máy chủ. Vui lòng thử lại.');
    });
  };

  const handleDeleteCustomQuestion = (id: string) => {
    setCustomQuestions((prev) => prev.filter((q) => q.id !== id));
    void deleteUserCustomQuestion(user.uid, id).catch(() => {
      setSyncError('Không thể xóa câu hỏi trên máy chủ. Vui lòng thử lại.');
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

    setMatchHistory((prev) => [record, ...prev].slice(0, 20));
    void saveUserMatchHistory(user.uid, record).catch(() => {
      setSyncError('Không thể lưu lịch sử trận đấu lên tài khoản Gmail.');
    });
  };

  const handleClearHistory = () => {
    const previous = matchHistory;
    setMatchHistory([]);
    void clearUserMatchHistory(user.uid, previous).catch(() => {
      setSyncError('Không thể xóa lịch sử trận đấu trên máy chủ.');
    });
  };

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    try {
      await signOut(auth);
    } catch {
      setSyncError('Không thể đăng xuất lúc này. Vui lòng thử lại.');
    }
  };

  const handleNavClick = (tab: AppTab) => {
    if (battleSession && tab !== 'arena') {
      setConfirmExitBattle(true);
      return;
    }
    setActiveTab(tab);
  };

  const displayLabel = user.displayName || user.email?.split('@')[0] || 'Tài khoản Gmail';
  const initials = displayLabel.trim().slice(0, 1).toUpperCase();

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

          {/* Zone 3: 1 primary action (Gmail Account Menu) */}
          <div className="relative shrink-0" ref={accountMenuRef}>
            <button
              type="button"
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              aria-expanded={accountMenuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {user.photoURL && !avatarFailed ? (
                <img
                  src={user.photoURL}
                  alt={displayLabel}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-7 h-7 rounded-md object-cover shrink-0"
                />
              ) : (
                <span className="w-7 h-7 rounded-md bg-[#14213D] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {initials}
                </span>
              )}
              <span className="text-xs font-semibold text-slate-800 max-w-[130px] truncate">
                {displayLabel}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>

            {accountMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 rounded-xl bg-white border border-slate-200 shadow-lg py-2 z-40 animate-settle"
              >
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-900 truncate">{displayLabel}</p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
                </div>

                {battleSession && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setConfirmExitBattle(true);
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    Rời trận đấu hiện tại
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleSignOut}
                  className="w-full text-left px-4 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  Đăng xuất Gmail
                </button>
              </div>
            )}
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

      {/* Sync Error Notice (if any) */}
      {syncError && (
        <div role="alert" className="bg-red-50 border-b border-red-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-red-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              {syncError}
            </p>
            <button
              type="button"
              onClick={() => setSyncError('')}
              className="text-xs font-semibold text-red-800 hover:underline whitespace-nowrap cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Mid-match Exit Confirmation Banner */}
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
        {syncingData && (
          <p className="text-xs text-slate-500 mb-4">
            Đang đồng bộ bộ câu hỏi tự tạo và lịch sử trận đấu cho {user.email}...
          </p>
        )}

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
          <span>
            Chiến Binh Anh Ngữ · Công cụ ôn tập từ Sample Test ENG201 (Test 1–6 &amp; Tự luận Ngữ
            pháp)
          </span>
          <span>Đang đăng nhập: {user.email}</span>
        </div>
      </footer>
    </div>
  );
}
