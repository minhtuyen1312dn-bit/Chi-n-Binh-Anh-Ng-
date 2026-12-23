import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { AlertCircle, BookOpen, ShieldCheck, Trophy } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { MedalIcon, WarriorEmblem } from './WarriorEmblem';

interface AuthGateProps {
  loading: boolean;
}

function mapFirebaseAuthError(code?: string): string {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Bạn đã đóng cửa sổ đăng nhập Gmail trước khi hoàn tất. Vui lòng thử lại.';
    case 'auth/popup-blocked':
      return 'Trình duyệt đang chặn cửa sổ bật lên (popup). Hãy cho phép popup cho trang này rồi thử lại.';
    case 'auth/network-request-failed':
      return 'Không thể kết nối mạng. Vui lòng kiểm tra đường truyền Internet và thử lại.';
    case 'auth/unauthorized-domain':
      return 'Tên miền hiện tại chưa được cấp phép đăng nhập trong cấu hình Firebase.';
    default:
      return 'Không thể đăng nhập bằng tài khoản Gmail lúc này. Vui lòng thử lại sau.';
  }
}

export function AuthGate({ loading }: AuthGateProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : undefined;
      setAuthError(mapFirebaseAuthError(code));
    } finally {
      setSigningIn(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-3 border-slate-200 border-t-[#14213D] animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">
            Đang kiểm tra trạng thái đăng nhập Gmail...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <span className="font-display text-lg font-extrabold tracking-tight text-[#14213D] whitespace-nowrap">
            Chiến Binh Anh Ngữ
          </span>
          <span className="text-xs font-medium text-slate-500">
            Cổng đăng nhập Giảng viên &amp; Học sinh
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm animate-settle">
          {/* Left Heraldic Showcase Panel */}
          <div className="lg:col-span-7 bg-[#14213D] text-white p-8 md:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-amber-300 tracking-wide">
                Đề cương ôn tập Tiếng Anh · ENG201 Sample Tests 1–6
              </p>
              <h1 className="text-3xl md:text-4xl font-bold leading-tight text-balance">
                Đăng nhập Gmail để bước vào Đấu Trường Chiến Binh
              </h1>
              <p className="text-slate-200 text-sm md:text-base leading-relaxed">
                Sử dụng tài khoản Google (Gmail) của bạn để tổ chức thi đấu trên lớp, lưu trữ bộ câu
                hỏi tự tạo riêng và theo dõi bảng vàng Thủ Lĩnh qua từng buổi học.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-white/10">
              <div className="space-y-1.5">
                <BookOpen className="w-5 h-5 text-amber-300" />
                <p className="text-sm font-bold">195 câu hỏi gốc</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Nguyên bản tiếng Anh từ Sample Test 1–6 &amp; Tự luận Ngữ pháp.
                </p>
              </div>
              <div className="space-y-1.5">
                <Trophy className="w-5 h-5 text-amber-300" />
                <p className="text-sm font-bold">3 vòng huy chương</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Chinh phục Đồng, Bạc, Vàng để tranh Vương miện Thủ Lĩnh.
                </p>
              </div>
              <div className="space-y-1.5">
                <ShieldCheck className="w-5 h-5 text-amber-300" />
                <p className="text-sm font-bold">Đồng bộ theo Gmail</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Câu hỏi tự tạo và lịch sử trận đấu được bảo mật theo tài khoản riêng.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <WarriorEmblem emblem="lion" size={38} />
              <WarriorEmblem emblem="eagle" size={38} />
              <WarriorEmblem emblem="phoenix" size={38} />
              <div className="h-6 w-px bg-white/15 mx-1" aria-hidden="true" />
              <MedalIcon tier="bronze" size={34} />
              <MedalIcon tier="silver" size={34} />
              <MedalIcon tier="gold" size={34} />
              <MedalIcon tier="commander" size={36} />
            </div>
          </div>

          {/* Right Sign-In Action Panel */}
          <div className="lg:col-span-5 p-8 md:p-10 flex flex-col justify-center space-y-6 bg-white">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-slate-900">Đăng nhập tài khoản</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Chọn tài khoản Gmail (Google) để xác thực và bắt đầu sử dụng phần mềm ngay lập tức.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs font-medium flex items-start gap-2.5 animate-shake"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-slate-50 active:scale-[0.99] border border-slate-300 text-slate-900 font-bold text-sm inline-flex items-center justify-center gap-3 transition-all shadow-xs disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {/* Google G Mark */}
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.09A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.3A7.22 7.22 0 0 1 4.9 12c0-.8.14-1.58.38-2.3V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.09C6.23 6.86 8.88 4.75 12 4.75z"
                />
              </svg>
              <span>{signingIn ? 'Đang mở cửa sổ Gmail...' : 'Đăng nhập bằng Gmail'}</span>
            </button>

            <div className="pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
              <p>Chỉ sử dụng thông tin cơ bản (tên hiển thị, ảnh đại diện và địa chỉ Gmail) để tạo không gian lưu trữ riêng.</p>
              <p>Không yêu cầu mật khẩu riêng và không truy cập hộp thư Gmail của bạn.</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
