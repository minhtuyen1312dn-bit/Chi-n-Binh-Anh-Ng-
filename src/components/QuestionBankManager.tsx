import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { OptionLetter, Question, QuestionType, SampleTestId } from '../types/game';
import { SAMPLE_SOURCES } from '../data/questionBank';

interface QuestionBankManagerProps {
  allQuestions: Question[];
  disabledIds: Set<string>;
  onToggleDisabled: (id: string) => void;
  onAddCustomQuestion: (q: Question) => void;
  onDeleteCustomQuestion: (id: string) => void;
}

export function QuestionBankManager({
  allQuestions,
  disabledIds,
  onToggleDisabled,
  onAddCustomQuestion,
  onDeleteCustomQuestion,
}: QuestionBankManagerProps) {
  const [sourceFilter, setSourceFilter] = useState<'ALL' | SampleTestId>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAnswers, setShowAnswers] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  // Create form state
  const [newType, setNewType] = useState<QuestionType>('mcq');
  const [newPrompt, setNewPrompt] = useState('');
  const [newDialogue, setNewDialogue] = useState('');
  const [newOptA, setNewOptA] = useState('');
  const [newOptB, setNewOptB] = useState('');
  const [newOptC, setNewOptC] = useState('');
  const [newOptD, setNewOptD] = useState('');
  const [newCorrectOpt, setNewCorrectOpt] = useState<OptionLetter>('A');
  const [newWrittenAnswers, setNewWrittenAnswers] = useState('');
  const [newRewritePrefix, setNewRewritePrefix] = useState('');
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [saveNotice, setSaveNotice] = useState<string>('');

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return allQuestions.filter((q) => {
      if (sourceFilter !== 'ALL' && q.source !== sourceFilter) return false;
      if (!qLower) return true;
      const inPrompt = q.prompt.toLowerCase().includes(qLower);
      const inDialogue = q.dialogueLine?.toLowerCase().includes(qLower) ?? false;
      const inAnswer = q.displayAnswer?.toLowerCase().includes(qLower) ?? false;
      return inPrompt || inDialogue || inAnswer;
    });
  }, [allQuestions, sourceFilter, searchQuery]);

  const activeCount = allQuestions.filter((q) => !disabledIds.has(q.id)).length;
  const customCount = allQuestions.filter((q) => q.isCustom).length;

  const resetForm = () => {
    setNewPrompt('');
    setNewDialogue('');
    setNewOptA('');
    setNewOptB('');
    setNewOptC('');
    setNewOptD('');
    setNewCorrectOpt('A');
    setNewWrittenAnswers('');
    setNewRewritePrefix('');
    setFormErrors([]);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];

    const promptTrim = newPrompt.trim();
    if (!promptTrim) {
      errors.push('Vui lòng nhập nội dung câu hỏi bằng tiếng Anh.');
    } else if (promptTrim.length < 8) {
      errors.push('Nội dung câu hỏi tiếng Anh quá ngắn (cần tối thiểu 8 ký tự).');
    }

    if (newType === 'mcq') {
      const opts = {
        A: newOptA.trim(),
        B: newOptB.trim(),
        C: newOptC.trim(),
        D: newOptD.trim(),
      };
      const emptyLetters = (['A', 'B', 'C', 'D'] as OptionLetter[]).filter((k) => !opts[k]);
      if (emptyLetters.length > 0) {
        errors.push(`Vui lòng nhập đầy đủ phương án: ${emptyLetters.join(', ')}.`);
      } else {
        const lowerValues = Object.values(opts).map((v) => v.toLowerCase());
        const uniqueCount = new Set(lowerValues).size;
        if (uniqueCount < 4) {
          errors.push('Các phương án A, B, C, D không được trùng lặp nội dung.');
        }
      }

      if (errors.length > 0) {
        setFormErrors(errors);
        return;
      }

      const created: Question = {
        id: `custom-${Date.now()}`,
        source: 'CUSTOM',
        sourceLabel: 'Câu tự tạo',
        numberLabel: `Câu #${customCount + 1}`,
        type: 'mcq',
        prompt: promptTrim,
        dialogueLine: newDialogue.trim() || undefined,
        options: opts,
        correctOption: newCorrectOpt,
        displayAnswer: `${newCorrectOpt}. ${opts[newCorrectOpt]}`,
        isCustom: true,
      };
      onAddCustomQuestion(created);
    } else {
      const answers = newWrittenAnswers
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);

      if (answers.length === 0) {
        errors.push(
          'Vui lòng nhập ít nhất một đáp án mẫu tiếng Anh (ngăn cách nhiều đáp án bằng dấu |).'
        );
      }

      if (errors.length > 0) {
        setFormErrors(errors);
        return;
      }

      const created: Question = {
        id: `custom-${Date.now()}`,
        source: 'CUSTOM',
        sourceLabel: 'Câu tự tạo',
        numberLabel: `Câu #${customCount + 1}`,
        type: 'written',
        instruction: newRewritePrefix.trim()
          ? 'Rewrite the following sentence without changing its meaning:'
          : 'Supply the correct form of the word/verb in brackets:',
        prompt: promptTrim,
        rewritePrefix: newRewritePrefix.trim() || undefined,
        acceptedAnswers: answers,
        displayAnswer: answers.join(' / '),
        isCustom: true,
      };
      onAddCustomQuestion(created);
    }

    resetForm();
    setIsCreating(false);
    setSourceFilter('CUSTOM');
    setSaveNotice('Đã lưu câu hỏi mới vào tài khoản Gmail của bạn.');
    window.setTimeout(() => setSaveNotice(''), 4000);
  };

  return (
    <div className="space-y-6 animate-settle">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Ngân hàng câu hỏi Sample Test ENG201
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Toàn bộ câu hỏi giữ nguyên nội dung tiếng Anh gốc (không dịch nghĩa). Giảng viên có thể
            bật/tắt câu hỏi hoặc thêm câu mới được lưu đồng bộ theo tài khoản Gmail.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAnswers((prev) => !prev)}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            {showAnswers ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showAnswers ? 'Ẩn đáp án' : 'Hiện đáp án'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreating((prev) => !prev);
              setFormErrors([]);
            }}
            className="px-4 py-2 rounded-lg bg-[#14213D] hover:bg-[#1E2F54] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            {isCreating ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {isCreating ? 'Đóng biểu mẫu' : 'Thêm câu hỏi mới'}
          </button>
        </div>
      </div>

      {/* Save Success Notice */}
      {saveNotice && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          {saveNotice}
        </div>
      )}

      {/* Create Custom Question Form */}
      {isCreating && (
        <form
          onSubmit={handleCreateSubmit}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-5 animate-settle"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Tạo câu hỏi tiếng Anh mới</h2>
              <p className="text-xs text-slate-500">
                Nhập câu hỏi và đáp án hoàn toàn bằng tiếng Anh để đồng bộ với Sample Test.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setNewType('mcq');
                  setFormErrors([]);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  newType === 'mcq'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Trắc nghiệm (A–D)
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewType('written');
                  setFormErrors([]);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  newType === 'written'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tự luận Ngữ pháp
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="custom-prompt"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                Nội dung câu hỏi (Tiếng Anh) *
              </label>
              <textarea
                id="custom-prompt"
                rows={2}
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                placeholder="Ví dụ: My brother usually ______ the dishes after dinner."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/15"
              />
            </div>

            {newType === 'mcq' ? (
              <>
                <div>
                  <label
                    htmlFor="custom-dialogue"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Dòng đối thoại thứ 2 (Không bắt buộc — dùng cho câu hội thoại)
                  </label>
                  <input
                    id="custom-dialogue"
                    type="text"
                    value={newDialogue}
                    onChange={(e) => setNewDialogue(e.target.value)}
                    placeholder='Ví dụ: Hoa: "______."'
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#14213D]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      ['A', newOptA, setNewOptA],
                      ['B', newOptB, setNewOptB],
                      ['C', newOptC, setNewOptC],
                      ['D', newOptD, setNewOptD],
                    ] as Array<[OptionLetter, string, (v: string) => void]>
                  ).map(([letter, val, setter]) => (
                    <div key={letter}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phương án {letter} *
                      </label>
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => setter(e.target.value)}
                        placeholder={`Nhập phương án ${letter} bằng tiếng Anh...`}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#14213D]"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <span className="block text-sm font-semibold text-slate-800 mb-2">
                    Đáp án đúng *
                  </span>
                  <div className="flex items-center gap-2">
                    {(['A', 'B', 'C', 'D'] as OptionLetter[]).map((letter) => (
                      <button
                        key={letter}
                        type="button"
                        onClick={() => setNewCorrectOpt(letter)}
                        className={`w-11 h-10 rounded-lg font-mono font-bold text-sm border transition-colors cursor-pointer ${
                          newCorrectOpt === letter
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {letter}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="custom-rewrite-prefix"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Gợi ý đầu câu viết lại (Không bắt buộc)
                  </label>
                  <input
                    id="custom-rewrite-prefix"
                    type="text"
                    value={newRewritePrefix}
                    onChange={(e) => setNewRewritePrefix(e.target.value)}
                    placeholder="Ví dụ: I have"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-written-answers"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Đáp án tiếng Anh chấp nhận * (ngăn cách bằng dấu |)
                  </label>
                  <input
                    id="custom-written-answers"
                    type="text"
                    value={newWrittenAnswers}
                    onChange={(e) => setNewWrittenAnswers(e.target.value)}
                    placeholder="Ví dụ: have not finished | haven't finished"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>
            )}
          </div>

          {formErrors.length > 0 && (
            <div
              role="alert"
              className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-900 animate-shake"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold">Thông tin nhập chưa hợp lệ:</p>
                  <ul className="list-disc pl-4 mt-1 space-y-0.5 text-xs text-red-800">
                    {formErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setIsCreating(false);
              }}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Lưu câu hỏi
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Source Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSourceFilter('ALL')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                sourceFilter === 'ALL'
                  ? 'bg-[#14213D] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tất cả ({allQuestions.length})
            </button>
            {SAMPLE_SOURCES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSourceFilter(s.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  sourceFilter === s.id
                    ? 'bg-[#14213D] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {s.label}
              </button>
            ))}
            {customCount > 0 && (
              <button
                type="button"
                onClick={() => setSourceFilter('CUSTOM')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  sourceFilter === 'CUSTOM'
                    ? 'bg-[#14213D] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Tự tạo ({customCount})
              </button>
            )}
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm từ khóa tiếng Anh..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#14213D]"
            />
          </div>
        </div>

        <p className="text-xs text-slate-500 tabular-nums">
          Đang hiển thị <strong>{filteredQuestions.length}</strong> câu hỏi · Đang bật trong bộ đề:{' '}
          <strong>
            {activeCount}/{allQuestions.length}
          </strong>{' '}
          câu
        </p>
      </div>

      {/* Question List */}
      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-200">
        {filteredQuestions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Không tìm thấy câu hỏi nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          filteredQuestions.map((q) => {
            const isDisabled = disabledIds.has(q.id);
            return (
              <div
                key={q.id}
                className={`p-5 transition-colors ${isDisabled ? 'bg-slate-50/80 opacity-60' : 'bg-white'}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    {/* Unboxed Metadata */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">{q.sourceLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.numberLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.type === 'mcq' ? 'Trắc nghiệm' : 'Tự luận Ngữ pháp'}</span>
                    </div>

                    {q.instruction && (
                      <p className="text-xs italic text-slate-500">{q.instruction}</p>
                    )}

                    <p className="text-base font-semibold text-slate-900 leading-snug">
                      {q.prompt}
                    </p>
                    {q.dialogueLine && (
                      <p className="text-base font-semibold text-slate-900 leading-snug">
                        {q.dialogueLine}
                      </p>
                    )}
                    {q.rewritePrefix && (
                      <p className="text-sm font-medium text-slate-700">
                        → {q.rewritePrefix} ___________________________
                      </p>
                    )}

                    {q.type === 'mcq' && q.options && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pt-1 text-sm">
                        {(['A', 'B', 'C', 'D'] as OptionLetter[]).map((letter) => {
                          const isAns = letter === q.correctOption;
                          return (
                            <p
                              key={letter}
                              className={
                                showAnswers && isAns
                                  ? 'font-bold text-emerald-800'
                                  : 'text-slate-700'
                              }
                            >
                              <span className="font-mono font-semibold mr-1.5">{letter}.</span>
                              {q.options![letter]}
                            </p>
                          );
                        })}
                      </div>
                    )}

                    {q.type === 'written' && showAnswers && (
                      <p className="text-sm text-emerald-800 font-semibold pt-1">
                        Đáp án mẫu: {q.displayAnswer}
                      </p>
                    )}
                  </div>

                  {/* Action Controls */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleDisabled(q.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isDisabled
                          ? 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {!isDisabled && <Check className="w-3.5 h-3.5" />}
                      {isDisabled ? 'Đã tắt' : 'Đang bật'}
                    </button>

                    {q.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomQuestion(q.id)}
                        title="Xóa câu hỏi tự tạo"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
