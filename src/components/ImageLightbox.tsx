import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

interface ImageLightboxProps {
  images: string[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}) => {
  const isOpen = activeIndex !== null && images.length > 0;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        onChangeIndex((activeIndex + 1) % images.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeIndex, images.length, onClose, onChangeIndex]);

  if (!isOpen || activeIndex === null) return null;

  const currentSrc = images[activeIndex];
  const hasMultiple = images.length > 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/90 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="이미지 원본 보기"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-3 z-10">
        <span className="text-xs font-mono tabular-nums text-neutral-300 bg-neutral-900/80 px-3 py-1.5 rounded-lg border border-neutral-700/60">
          {activeIndex + 1} / {images.length}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="라이트박스 닫기"
          className="p-2.5 text-neutral-200 hover:text-white bg-neutral-900/80 hover:bg-neutral-800 rounded-lg border border-neutral-700/60 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {hasMultiple && (
        <button
          type="button"
          onClick={() => onChangeIndex((activeIndex - 1 + images.length) % images.length)}
          aria-label="이전 이미지"
          className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-2.5 text-neutral-200 hover:text-white bg-neutral-900/75 hover:bg-neutral-800 rounded-full border border-neutral-700/60 transition-colors z-10"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}

      <div className="max-w-5xl max-h-[85vh] flex items-center justify-center">
        <ResilientImage
          src={currentSrc}
          alt={`첨부 이미지 ${activeIndex + 1}`}
          className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl select-none"
          fallbackClassName="w-80 h-60 rounded-lg"
        />
      </div>

      {hasMultiple && (
        <button
          type="button"
          onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
          aria-label="다음 이미지"
          className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-2.5 text-neutral-200 hover:text-white bg-neutral-900/75 hover:bg-neutral-800 rounded-full border border-neutral-700/60 transition-colors z-10"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};
