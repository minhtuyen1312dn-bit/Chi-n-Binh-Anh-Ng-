import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Layers,
  Play,
  Plus,
  Shield,
  Swords,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  ArenaConfig,
  EmblemId,
  GameMode,
  Question,
  Round3Format,
  SampleTestId,
} from '../types/game';
import { ROUND_SPECS, SAMPLE_SOURCES } from '../data/questionBank';
import { EMBLEM_OPTIONS, MedalIcon, WarriorEmblem } from './WarriorEmblem';

export interface WarriorDraft {
  id: string;
  name: string;
  emblem: EmblemId;
}

interface ArenaSetupProps {
  allQuestions: Question[];
  disabledIds: Set<string>;
  config: ArenaConfig;
  warriors: WarriorDraft[];
  onChangeConfig: (next: ArenaConfig) => void;
  onChangeWarriors: (next: WarriorDraft[]) => void;
  onStartBattle: () => string | null;
}

export function ArenaSetup({
  allQuestions,
  disabledIds,
  config,
  warriors,
  onChangeConfig,
  onChangeWarriors,
  onStartBattle,
}: ArenaSetupProps) {
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const activeQuestions = allQuestions.filter((q) => !disabledIds.has(q.id));
  const customQuestionsCount = activeQuestions.filter((q) => q.source === 'CUSTOM').length;

  const getSourceCount = (sourceId: SampleTestId) =>
    activeQuestions.filter((q) => q.source === sourceId).length;

  const selectedPoolCount = activeQuestions.filter((q) =>
    config.selectedSources.includes(q.source)
  ).length;
  const selectedWrittenCount = activeQuestions.filter(
    (q) => config.selectedSources.includes(q.source) && q.type === 'written'
  ).length;

  const clearErrors = () => {
    if (validationErrors.length > 0) setValidationErrors([]);
    if (Object.keys(fieldErrors).length > 0) setFieldErrors({});
  };

  const handleModeChange = (mode: GameMode) => {
    clearErrors();
    onChangeConfig({ ...config, mode });
    if (mode === 'solo' && warriors.length > 1) {
      onChangeWarriors([warriors[0]]);
    } else if (mode === 'versus' && warriors.length < 2) {
      const nextEmblem = EMBLEM_OPTIONS[1].id;
      onChangeWarriors([
        warriors[0] ?? { id: 'w-1', name: 'Đội Sư Tử', emblem: 'lion' },
        { id: `w-${Date.now()}`, name: 'Đội Đại Bàng', emblem: nextEmblem },
      ]);
    }
  };

  const handleAddWarrior = () => {
    clearErrors();
    if (warriors.length >= 6) return;
    const usedEmblems = new Set(warriors.map((w) => w.emblem));
    const availableEmblem =
      EMBLEM_OPTIONS.find((e) => !usedEmblems.has(e.id))?.id ??
      EMBLEM_OPTIONS[warriors.length % EMBLEM_OPTIONS.length].id;
    onChangeWarriors([
      ...warriors,
      {
        id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `Chiến binh ${warriors.length + 1}`,
        emblem: availableEmblem,
      },
    ]);
  };

  const handleRemoveWarrior = (id: string) => {
    clearErrors();
    if (config.mode === 'versus' && warriors.length <= 2) {
      setValidationErrors(['Chế độ Thi đấu đối kháng cần tối thiểu 2 chiến binh (hoặc 2 đội).']);
      return;
    }
    if (warriors.length <= 1) return;
    onChangeWarriors(warriors.filter((w) => w.id !== id));
  };

  const handleUpdateWarrior = (id: string, patch: Partial<WarriorDraft>) => {
    clearErrors();
    onChangeWarriors(warriors.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  };

  const toggleSource = (sourceId: SampleTestId) => {
    clearErrors();
    const exists = config.selectedSources.includes(sourceId);
    const nextSources = exists
      ? config.selectedSources.filter((s) => s !== sourceId)
      : [...config.selectedSources, sourceId];
    onChangeConfig({ ...config, selectedSources: nextSources });
  };

  const selectAllSources = () => {
    clearErrors();
    const allIds: SampleTestId[] = SAMPLE_SOURCES.map((s) => s.id);
    if (customQuestionsCount > 0) allIds.push('CUSTOM');
    onChangeConfig({ ...config, selectedSources: allIds });
  };

  const clearAllSources = () => {
    clearErrors();
    onChangeConfig({ ...config, selectedSources: [] });
  };

  const handleValidateAndStart = () => {
    const errors: string[] = [];
    const nextFieldErrors: Record<string, string> = {};

    const visibleWarriors = config.mode === 'solo' ? warriors.slice(0, 1) : warriors;

    if (config.mode === 'versus' && visibleWarriors.length < 2) {
      errors.push('Chế độ Thi đấu cần tối thiểu 2 chiến binh.');
    }

    const seenNames = new Map<string, string>();
    visibleWarriors.forEach((w, index) => {
      const trimmed = w.name.trim();
      if (!trimmed) {
        nextFieldErrors[w.id] = `Vui lòng nhập tên cho chiến binh số ${index + 1}.`;
        errors.push(`Chiến binh số ${index + 1} đang bị bỏ trống tên.`);
      } else if (trimmed.length < 2) {
        nextFieldErrors[w.id] = 'Tên chiến binh cần có ít nhất 2 ký tự.';
        errors.push(`Tên "${trimmed}" quá ngắn (cần tối thiểu 2 ký tự).`);
      } else if (trimmed.length > 28) {
        nextFieldErrors[w.id] = 'Tên chiến binh không vượt quá 28 ký tự.';
        errors.push(`Tên "${trimmed}" vượt quá 28 ký tự.`);
      } else {
        const lower = trimmed.toLowerCase();
        if (seenNames.has(lower)) {
          nextFieldErrors[w.id] = 'Tên này bị trùng với một chiến binh khác.';
          errors.push(`Tên chiến binh "${trimmed}" bị trùng lặp. Vui lòng đặt tên khác nhau.`);
        } else {
          seenNames.set(lower, w.id);
        }
      }
    });

    if (config.selectedSources.length === 0) {
      errors.push('Vui lòng chọn ít nhất một bài Sample Test để tạo bộ câu hỏi.');
    } else if (selectedPoolCount === 0) {
      errors.push('Các đề bạn chọn hiện không có câu hỏi nào đang được bật trong Ngân hàng câu hỏi.');
    }

    if (config.round3Format === 'written' && selectedWrittenCount === 0) {
      errors.push(
        'Vòng 3 đang chọn dạng Tự luận Ngữ pháp, nhưng bạn chưa tích chọn nguồn "Tự luận Ngữ pháp".'
      );
    }

    if (errors.length > 0) {
      setFieldErrors(nextFieldErrors);
      setValidationErrors(errors);
      return;
    }

    const deckError = onStartBattle();
    if (deckError) {
      setValidationErrors([deckError]);
    }
  };

  const activeWarriorsList = config.mode === 'solo' ? warriors.slice(0, 1) : warriors;

  return (
    <div className="space-y-8 animate-settle">
      {/* Hero Banner — Clean Daylight Royal Navy */}
      <section className="rounded-xl bg-[#14213D] text-white p-6 md:p-8 border border-[#1E2F54]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-medium text-amber-300 tracking-wide">
              Đề cương ôn tập Tiếng Anh · ENG201 Sample Tests 1–6 &amp; Tự luận Ngữ pháp
            </p>
            <h1 className="text-3xl md:text-4xl font-bold leading-tight text-balance">
              Đấu Trường Chiến Binh Anh Ngữ
            </h1>
            <p className="text-slate-200 text-base leading-relaxed max-w-2xl">
              Học sinh ôn tập và tranh tài trực tiếp trên các câu hỏi tiếng Anh nguyên bản từ Sample Test,
              chinh phục lần lượt Huy chương Đồng, Bạc, Vàng qua 3 vòng đấu để đăng quang danh hiệu{' '}
              <span className="font-semibold text-amber-300">Thủ Lĩnh Đấu Trường</span>.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm text-slate-300">
              <span className="tabular-nums">{activeQuestions.length} câu hỏi tiếng Anh sẵn sàng</span>
              <span aria-hidden="true">·</span>
              <span>3 vòng chinh phục huy chương</span>
              <span aria-hidden="true">·</span>
              <span>Giữ nguyên đề tiếng Anh, không dịch nghĩa</span>
            </div>
          </div>

          {/* 3-Round Medal Progression Preview */}
          <div className="lg:col-span-5 bg-[#1B2B4E] rounded-lg p-5 border border-white/10">
            <h2 className="text-sm font-semibold text-slate-100 mb-4">
              Lộ trình thăng cấp Thủ Lĩnh
            </h2>
            <div className="grid grid-cols-4 gap-3 text-center">
              <div className="flex flex-col items-center gap-1.5">
                <MedalIcon tier="bronze" size={42} />
                <span className="text-xs font-semibold text-amber-200">Vòng 1</span>
                <span className="text-[11px] text-slate-300 leading-tight">Huy chương Đồng</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <MedalIcon tier="silver" size={42} />
                <span className="text-xs font-semibold text-slate-200">Vòng 2</span>
                <span className="text-[11px] text-slate-300 leading-tight">Huy chương Bạc</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <MedalIcon tier="gold" size={42} />
                <span className="text-xs font-semibold text-amber-300">Vòng 3</span>
                <span className="text-[11px] text-slate-300 leading-tight">Huy chương Vàng</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <MedalIcon tier="commander" size={42} />
                <span className="text-xs font-semibold text-amber-400">Đăng quang</span>
                <span className="text-[11px] text-slate-300 leading-tight">Thủ Lĩnh</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Configuration Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): Mode & Warrior Roster */}
        <div className="lg:col-span-7 space-y-6">
          {/* Mode Selection */}
          <section className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">1. Chế độ thi đấu</h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Chọn hình thức thi đấu nhóm trên lớp hoặc học sinh tự ôn luyện cá nhân.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleModeChange('versus')}
                className={`text-left p-4 rounded-lg border transition-all cursor-pointer ${
                  config.mode === 'versus'
                    ? 'border-[#14213D] bg-slate-50 ring-1 ring-[#14213D]'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-2 font-semibold text-slate-900">
                    <Users className="w-4 h-4 text-[#14213D]" />
                    Thi đấu Chiến Binh
                  </span>
                  {config.mode === 'versus' && (
                    <Check className="w-4 h-4 text-[#14213D]" />
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Từ 2 đến 6 chiến binh (hoặc đội chơi) luân phiên trả lời câu hỏi qua 3 vòng để tranh ngôi Thủ Lĩnh.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange('solo')}
                className={`text-left p-4 rounded-lg border transition-all cursor-pointer ${
                  config.mode === 'solo'
                    ? 'border-[#14213D] bg-slate-50 ring-1 ring-[#14213D]'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-2 font-semibold text-slate-900">
                    <User className="w-4 h-4 text-[#14213D]" />
                    Tự luyện cá nhân
                  </span>
                  {config.mode === 'solo' && (
                    <Check className="w-4 h-4 text-[#14213D]" />
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  1 chiến binh tự chinh phục đủ 3 vòng Đồng, Bạc, Vàng để hoàn thành danh hiệu Thủ Lĩnh.
                </p>
              </button>
            </div>
          </section>

          {/* Warriors Roster */}
          <section className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  2. Danh sách Chiến Binh ({activeWarriorsList.length}
                  {config.mode === 'versus' ? '/6' : ''})
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Nhập tên học sinh hoặc tên đội và chọn biểu tượng khiên đại diện.
                </p>
              </div>
              {config.mode === 'versus' && (
                <button
                  type="button"
                  onClick={handleAddWarrior}
                  disabled={warriors.length >= 6}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Thêm chiến binh
                </button>
              )}
            </div>

            <div className="space-y-3">
              {activeWarriorsList.map((warrior, idx) => {
                const err = fieldErrors[warrior.id];
                return (
                  <div
                    key={warrior.id}
                    className={`p-4 rounded-lg border transition-colors ${
                      err ? 'border-red-300 bg-red-50/40' : 'border-slate-200 bg-slate-50/60'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <WarriorEmblem emblem={warrior.emblem} size={42} className="shrink-0" />
                        <div className="flex-1 min-w-0">
                          <label
                            htmlFor={`warrior-name-${warrior.id}`}
                            className="block text-xs font-medium text-slate-600 mb-1"
                          >
                            Tên chiến binh / đội #{idx + 1}
                          </label>
                          <input
                            id={`warrior-name-${warrior.id}`}
                            type="text"
                            value={warrior.name}
                            onChange={(e) =>
                              handleUpdateWarrior(warrior.id, { name: e.target.value })
                            }
                            placeholder="Nhập tên chiến binh hoặc tên nhóm..."
                            className={`w-full px-3 py-2 text-sm rounded-md bg-white border focus:outline-none focus:ring-2 transition-colors ${
                              err
                                ? 'border-red-400 focus:ring-red-200 text-red-900'
                                : 'border-slate-300 focus:border-[#14213D] focus:ring-[#14213D]/15 text-slate-900'
                            }`}
                          />
                        </div>
                      </div>

                      {/* Emblem Picker + Delete */}
                      <div className="flex items-center justify-between sm:justify-end gap-2 pt-1 sm:pt-5">
                        <div className="flex items-center gap-1" role="group" aria-label="Chọn biểu tượng">
                          {EMBLEM_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              title={opt.label}
                              onClick={() => handleUpdateWarrior(warrior.id, { emblem: opt.id })}
                              className={`p-1 rounded-md border transition-all cursor-pointer ${
                                warrior.emblem === opt.id
                                  ? 'border-[#14213D] bg-white shadow-xs scale-105'
                                  : 'border-transparent hover:bg-white/80 opacity-65 hover:opacity-100'
                              }`}
                            >
                              <WarriorEmblem emblem={opt.id} size={24} />
                            </button>
                          ))}
                        </div>

                        {config.mode === 'versus' && (
                          <button
                            type="button"
                            onClick={() => handleRemoveWarrior(warrior.id)}
                            title="Xóa chiến binh này"
                            aria-label={`Xóa ${warrior.name || `chiến binh ${idx + 1}`}`}
                            className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {err && (
                      <p className="mt-2 text-xs font-medium text-red-700 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {err}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Sample Test Source & Match Parameters */}
        <div className="lg:col-span-5 space-y-6">
          {/* Sample Test Source Selector */}
          <section className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">3. Nguồn đề Sample Test</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Đang chọn <strong className="tabular-nums text-slate-900">{selectedPoolCount}</strong> câu hỏi tiếng Anh
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={selectAllSources}
                  className="text-[#14213D] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Chọn tất cả
                </button>
                <span className="text-slate-300">/</span>
                <button
                  type="button"
                  onClick={clearAllSources}
                  className="text-slate-500 hover:text-slate-800 hover:underline whitespace-nowrap cursor-pointer"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SAMPLE_SOURCES.map((source) => {
                const count = getSourceCount(source.id);
                const checked = config.selectedSources.includes(source.id);
                return (
                  <button
                    key={source.id}
                    type="button"
                    onClick={() => toggleSource(source.id)}
                    className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#14213D] bg-slate-50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {source.label}
                      </span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                          checked
                            ? 'bg-[#14213D] border-[#14213D] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {count} câu · {source.type === 'written' ? 'Tự luận' : 'Trắc nghiệm'}
                    </p>
                  </button>
                );
              })}

              {customQuestionsCount > 0 && (
                <button
                  type="button"
                  onClick={() => toggleSource('CUSTOM')}
                  className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    config.selectedSources.includes('CUSTOM')
                      ? 'border-[#14213D] bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      Câu giảng viên tạo
                    </span>
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                        config.selectedSources.includes('CUSTOM')
                          ? 'bg-[#14213D] border-[#14213D] text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {config.selectedSources.includes('CUSTOM') && <Check className="w-3 h-3" />}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {customQuestionsCount} câu tùy chỉnh
                  </p>
                </button>
              )}
            </div>
          </section>

          {/* Rules & Round Parameters */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">4. Tùy chỉnh trận đấu</h2>

            {/* Questions per warrior per round */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-slate-800 inline-flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-slate-500" />
                  Số câu mỗi chiến binh / vòng
                </label>
                <span className="text-xs text-slate-500 tabular-nums">
                  Tổng: {config.questionsPerWarriorPerRound * activeWarriorsList.length} câu/vòng
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      clearErrors();
                      onChangeConfig({ ...config, questionsPerWarriorPerRound: num });
                    }}
                    className={`py-2 text-sm font-semibold rounded-lg border transition-colors tabular-nums cursor-pointer ${
                      config.questionsPerWarriorPerRound === num
                        ? 'bg-[#14213D] text-white border-[#14213D]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {num} câu
                  </button>
                ))}
              </div>
            </div>

            {/* Timer per question */}
            <div>
              <label className="text-sm font-semibold text-slate-800 inline-flex items-center gap-1.5 mb-2">
                <Clock className="w-4 h-4 text-slate-500" />
                Thời gian trả lời mỗi câu
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {[
                  { label: 'Tự do', value: 0 },
                  { label: '15s', value: 15 },
                  { label: '20s', value: 20 },
                  { label: '30s', value: 30 },
                  { label: '45s', value: 45 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      clearErrors();
                      onChangeConfig({ ...config, secondsPerQuestion: opt.value });
                    }}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-colors tabular-nums whitespace-nowrap cursor-pointer ${
                      config.secondsPerQuestion === opt.value
                        ? 'bg-[#14213D] text-white border-[#14213D]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Round 3 Format */}
            <div>
              <label className="text-sm font-semibold text-slate-800 inline-flex items-center gap-1.5 mb-2">
                <Shield className="w-4 h-4 text-slate-500" />
                Hình thức Vòng 3 (Quyết Chiến Thủ Lĩnh)
              </label>
              <div className="space-y-2">
                {(
                  [
                    {
                      id: 'mcq',
                      title: 'Trắc nghiệm tổng hợp (A/B/C/D)',
                      desc: 'Thi đấu nhanh toàn bộ bằng trắc nghiệm Sample Test.',
                    },
                    {
                      id: 'written',
                      title: 'Tự luận Ngữ pháp (Phần III)',
                      desc: 'Chia động từ & viết lại câu tiếng Anh chuẩn xác.',
                    },
                    {
                      id: 'mixed',
                      title: 'Kết hợp Trắc nghiệm & Tự luận',
                      desc: 'Xen kẽ cả câu hỏi trắc nghiệm và tự luận ngữ pháp.',
                    },
                  ] as Array<{ id: Round3Format; title: string; desc: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      clearErrors();
                      let nextSources = config.selectedSources;
                      if (
                        (item.id === 'written' || item.id === 'mixed') &&
                        !nextSources.includes('WRITTEN_GRAMMAR')
                      ) {
                        nextSources = [...nextSources, 'WRITTEN_GRAMMAR'];
                      }
                      onChangeConfig({
                        ...config,
                        round3Format: item.id,
                        selectedSources: nextSources,
                      });
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                      config.round3Format === item.id
                        ? 'border-[#14213D] bg-slate-50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                      {config.round3Format === item.id && (
                        <Check className="w-4 h-4 text-[#14213D] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Validation Errors Alert Box */}
            {validationErrors.length > 0 && (
              <div
                role="alert"
                className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-900 animate-shake"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold">Không thể bắt đầu trận đấu — vui lòng kiểm tra lại:</p>
                    <ul className="list-disc pl-4 space-y-0.5 text-xs text-red-800">
                      {validationErrors.map((msg, i) => (
                        <li key={i}>{msg}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Primary CTA */}
            <button
              type="button"
              onClick={handleValidateAndStart}
              className="w-full py-3.5 px-5 rounded-lg bg-[#D97706] hover:bg-[#B45309] active:scale-[0.99] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <Swords className="w-5 h-5" />
              Bắt đầu Đấu Trường (3 Vòng)
            </button>
          </section>
        </div>
      </div>

      {/* Quick 3-Round Summary Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {ROUND_SPECS.map((spec) => (
          <div
            key={spec.round}
            className="bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-4"
          >
            <MedalIcon tier={spec.medal} size={44} className="shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">{spec.name}</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{spec.subtitle}</p>
              <p className="text-xs font-medium text-slate-500 mt-2 tabular-nums">
                +{spec.basePoints} điểm/câu · Đạt ≥ {Math.round(spec.passRatio * 100)}% nhận {spec.medalName}
              </p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
