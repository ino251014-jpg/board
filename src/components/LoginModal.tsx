import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  reasonMessage?: string;
  onClose: () => void;
  onGoogleLogin: () => Promise<void>;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  reasonMessage,
  onClose,
  onGoogleLogin,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setIsSubmitting(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleGoogleClick = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setError('로그인 창이 닫혔습니다. 다시 시도해 주세요.');
      } else if (msg.includes('popup-blocked')) {
        setError('브라우저 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.');
      } else if (msg.includes('unauthorized-domain')) {
        setError(
          '현재 도메인이 Firebase 승인된 도메인에 등록되지 않았습니다. Firebase 콘솔 > Authentication > 설정 > 승인된 도메인에 현재 주소를 추가해 주세요.'
        );
      } else {
        setError('로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white border border-neutral-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-100">
          <div>
            <h2 id="login-modal-title" className="text-lg font-bold text-neutral-900">
              로그인
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Google 계정으로 로그인하여 글을 작성하고 소통해 보세요.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="닫기"
            className="p-2 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {reasonMessage && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-neutral-700 bg-neutral-100 border border-neutral-200 rounded-lg">
              {reasonMessage}
            </div>
          )}

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleGoogleClick}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-xl transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
            )}
            <span>{isSubmitting ? '로그인 중...' : 'Google 계정으로 로그인'}</span>
          </button>

          {error && (
            <p className="text-xs font-medium text-rose-600 text-center" role="alert">
              {error}
            </p>
          )}

          <p className="text-[11px] text-center text-neutral-400 leading-relaxed">
            게시글과 댓글은 클라우드 데이터베이스에 안전하게 동기화되며,
            <br />
            본인이 작성한 글과 댓글만 수정·삭제할 수 있습니다.
          </p>
        </div>
      </div>
    </div>
  );
};
