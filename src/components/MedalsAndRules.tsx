import React from 'react';
import { Award, CheckCircle2, Clock, Flame, ShieldCheck, Trash2 } from 'lucide-react';
import { MatchRecord, MedalTier } from '../types/game';
import { ROUND_SPECS } from '../data/questionBank';
import { MEDAL_META, MedalIcon, WarriorEmblem } from './WarriorEmblem';

interface MedalsHallProps {
  history: MatchRecord[];
  onClearHistory: () => void;
}

export function MedalsHall({ history, onClearHistory }: MedalsHallProps) {
  const tiers: MedalTier[] = ['bronze', 'silver', 'gold', 'commander'];

  return (
    <div className="space-y-8 animate-settle">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
          Hệ thống Huy chương &amp; Bảng Vàng Thủ Lĩnh
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Mỗi vòng thi đấu tương ứng một cấp bậc huy chương. Chiến binh xuất sắc nhất sau 3 vòng
          sẽ nhận Vương miện Thủ Lĩnh.
        </p>
      </div>

      {/* 4 Medal Tiers Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tiers.map((tier, idx) => {
          const meta = MEDAL_META[tier];
          return (
            <div
              key={tier}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col items-start gap-3"
            >
              <MedalIcon tier={tier} size={52} />
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {idx < 3 ? `Cấp bậc ${idx + 1}` : 'Danh hiệu cao nhất'}
                </p>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">{meta.name}</h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {meta.description}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Local Hall of Commanders */}
      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Lịch sử Thủ Lĩnh đã đăng quang ({history.length} trận)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lưu đồng bộ theo tài khoản Gmail đang đăng nhập để theo dõi kết quả các lượt thi đấu.
            </p>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:text-red-700 hover:border-red-300 hover:bg-red-50 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Xóa lịch sử trận đấu
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
            <Award className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              Chưa có Thủ Lĩnh nào được ghi danh
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Hoàn thành đủ 3 vòng thi đấu tại Đấu Trường để vinh danh chiến binh dẫn đầu tại đây.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-3">Thời gian</th>
                  <th className="py-3 px-3">Thủ Lĩnh đăng quang</th>
                  <th className="py-3 px-3">Chế độ</th>
                  <th className="py-3 px-3">Nguồn đề</th>
                  <th className="py-3 pl-3 text-right">Điểm Thủ Lĩnh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {history.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-3 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {rec.playedAt}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2.5">
                        <WarriorEmblem emblem={rec.leaderEmblem} size={30} />
                        <span className="font-bold text-slate-900">{rec.leaderName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-600">
                      {rec.mode === 'versus'
                        ? `Thi đấu (${rec.totalWarriors} chiến binh)`
                        : 'Tự luyện cá nhân'}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-600 max-w-xs truncate">
                      {rec.sourcesUsed.join(', ')}
                    </td>
                    <td className="py-3.5 pl-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {rec.leaderScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function RulesGuide({ onGoToArena }: { onGoToArena: () => void }) {
  return (
    <div className="max-w-4xl space-y-6 animate-settle">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
          Luật thi đấu Chiến Binh Anh Ngữ
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Hướng dẫn nhanh dành cho giảng viên tổ chức trên lớp và học sinh tham gia ôn tập.
        </p>
      </div>

      {/* 3 Rounds Breakdown */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">1. Cấu trúc 3 vòng đấu</h2>
        <div className="divide-y divide-slate-100">
          {ROUND_SPECS.map((r) => (
            <div key={r.round} className="py-4 first:pt-1 last:pb-1 flex items-start gap-4">
              <MedalIcon tier={r.medal} size={44} className="shrink-0" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">{r.name}</h3>
                <p className="text-sm text-slate-600">{r.subtitle}</p>
                <p className="text-xs font-medium text-slate-500 tabular-nums">
                  Điểm chuẩn: +{r.basePoints} điểm/câu · Chuẩn đạt {r.medalName}: từ{' '}
                  {Math.round(r.passRatio * 100)}% câu đúng trở lên.
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Scoring Formula */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">2. Cơ chế tính điểm &amp; Danh hiệu Thủ Lĩnh</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <p className="text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              Điểm cơ bản theo vòng
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Vòng 1 cộng 100 điểm, Vòng 2 cộng 150 điểm và Vòng 3 cộng 200 điểm cho mỗi câu trả lời tiếng Anh chính xác.
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <p className="text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#14213D]" />
              Thưởng tốc độ
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Khi bật đồng hồ đếm ngược, trả lời đúng càng nhanh nhận thêm tối đa +40 điểm tốc độ cho mỗi câu.
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <p className="text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-600" />
              Thưởng chuỗi thắng
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Từ câu đúng thứ 2 liên tiếp trở đi, mỗi bước chuỗi cộng thêm +25 điểm (+25, +50, +75...). Trả lời sai sẽ đặt lại chuỗi về 0.
            </p>
          </div>
        </div>
      </section>

      {/* Language & Classroom Note */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#14213D]" />
          3. Nguyên tắc ôn tập chuẩn ENG201
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700 leading-relaxed">
          <li>
            <strong>Giữ nguyên tiếng Anh gốc:</strong> Toàn bộ câu hỏi và đáp án từ Sample Test 1–6
            và Phần III Tự luận Ngữ pháp được hiển thị nguyên bản, không dịch nghĩa sang tiếng Việt
            để học sinh rèn phản xạ đọc hiểu trực tiếp.
          </li>
          <li>
            <strong>Kiểm tra nhập liệu rõ ràng:</strong> Khi học sinh nhập trống hoặc nhập ký tự
            không hợp lệ ở vòng Tự luận, hệ thống sẽ báo lỗi bằng tiếng Việt mà không trừ lượt oan.
          </li>
          <li>
            <strong>Ôn tập ngay sau trận đấu:</strong> Tại màn hình lễ đăng quang Thủ Lĩnh, giảng
            viên có thể mở danh sách toàn bộ câu trả lời sai trong trận để giải thích và củng cố ngay.
          </li>
        </ul>

        <div className="pt-3">
          <button
            type="button"
            onClick={onGoToArena}
            className="px-5 py-2.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm transition-colors cursor-pointer"
          >
            Quay về thiết lập Đấu Trường
          </button>
        </div>
      </section>
    </div>
  );
}
