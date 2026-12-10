import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  Trash2,
} from 'lucide-react';
import { Post, PostInput } from '../types/board';
import { compressImageToDataUrl } from '../utils/imageUtils';
import { ResilientImage } from './ResilientImage';

interface PostEditorProps {
  initialPost?: Post | null;
  initialImages?: string[];
  defaultNickname: string;
  onCancel: () => void;
  onSubmit: (input: PostInput) => Promise<void>;
}

const MAX_IMAGES = 5;
const EMPTY_IMAGES: string[] = [];

export const PostEditor: React.FC<PostEditorProps> = ({
  initialPost,
  initialImages = EMPTY_IMAGES,
  defaultNickname,
  onCancel,
  onSubmit,
}) => {
  const isEditing = Boolean(initialPost);
  const [authorNickname, setAuthorNickname] = useState(
    initialPost?.authorNickname ?? defaultNickname
  );
  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [content, setContent] = useState(initialPost?.content ?? '');
  const [images, setImages] = useState<string[]>(initialImages);
  const [hasModifiedImages, setHasModifiedImages] = useState(false);
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isEditing && !hasModifiedImages) {
      setImages(initialImages);
    }
  }, [isEditing, initialImages, hasModifiedImages]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const remainingSlots = MAX_IMAGES - images.length;

    if (remainingSlots <= 0) {
      setError(`사진은 최대 ${MAX_IMAGES}장까지 첨부할 수 있습니다.`);
      e.target.value = '';
      return;
    }

    const selectedFiles = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      setError(
        `최대 ${MAX_IMAGES}장까지만 첨부 가능하여 앞의 ${remainingSlots}장만 추가됩니다.`
      );
    } else {
      setError('');
    }

    setIsProcessingImages(true);
    try {
      const compressed = await Promise.all(
        selectedFiles.map((file) => compressImageToDataUrl(file))
      );
      setHasModifiedImages(true);
      setImages((prev) => [...prev, ...compressed.map((item) => item.dataUrl)]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '이미지 처리 중 오류가 발생했습니다.'
      );
    } finally {
      setIsProcessingImages(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = (index: number) => {
    setHasModifiedImages(true);
    setImages((prev) => prev.filter((_, idx) => idx !== index));
    setError('');
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    setHasModifiedImages(true);
    setImages((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = temp;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('제목을 입력해 주세요.');
      return;
    }
    if (!content.trim()) {
      setError('본문 내용을 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await onSubmit({
        title: title.trim(),
        content: content.trim(),
        authorNickname: authorNickname.trim() || '익명',
        images,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : '저장 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900 transition-colors disabled:opacity-50"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>목록으로</span>
        </button>

        <h1 className="text-base sm:text-lg font-bold text-neutral-900">
          {isEditing ? '게시글 수정' : '새 글 작성'}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-7 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="post-title"
              className="block text-xs font-semibold text-neutral-700 mb-2"
            >
              제목
            </label>
            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              maxLength={120}
              placeholder="제목을 입력해 주세요"
              className="w-full px-4 py-2.5 text-base bg-white border border-neutral-200 rounded-xl text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="post-author"
              className="block text-xs font-semibold text-neutral-700 mb-2"
            >
              작성자 닉네임
            </label>
            <input
              id="post-author"
              type="text"
              value={authorNickname}
              onChange={(e) => setAuthorNickname(e.target.value)}
              maxLength={24}
              placeholder="익명"
              className="w-full px-4 py-2.5 text-base bg-white border border-neutral-200 rounded-xl text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 transition-colors"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="post-content"
              className="block text-xs font-semibold text-neutral-700"
            >
              본문
            </label>
            <span className="text-xs text-neutral-400 tabular-nums">
              {content.length} / 10,000자
            </span>
          </div>
          <textarea
            id="post-content"
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError('');
            }}
            maxLength={10000}
            rows={10}
            placeholder="나누고 싶은 생각이나 일상의 기록을 자유롭게 작성해 주세요."
            className="w-full px-4 py-3 text-sm sm:text-[15px] leading-relaxed bg-white border border-neutral-200 rounded-xl text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 transition-colors resize-y min-h-[220px]"
          />
        </div>

        {/* Image Upload & Reorder */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="block text-xs font-semibold text-neutral-700">
                사진 첨부 (최대 {MAX_IMAGES}장)
              </span>
              <span className="text-xs text-neutral-500">
                업로드 시 브라우저에서 자동 리사이즈 및 압축되며, 첫 번째 사진이 목록 대표 썸네일이 됩니다.
              </span>
            </div>
            <span className="text-xs font-mono tabular-nums text-neutral-500 shrink-0">
              {images.length} / {MAX_IMAGES}
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-3">
            {images.length < MAX_IMAGES && (
              <button
                type="button"
                disabled={isProcessingImages || isSubmitting}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-neutral-700 bg-neutral-50 hover:bg-neutral-100 border border-dashed border-neutral-300 rounded-xl transition-colors disabled:opacity-60"
              >
                {isProcessingImages ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ImagePlus className="w-4 h-4 text-neutral-500" aria-hidden="true" />
                )}
                <span>{isProcessingImages ? '이미지 압축 중...' : '사진 선택'}</span>
              </button>
            )}
          </div>

          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-2">
              {images.map((src, index) => (
                <div
                  key={`${index}-${src.slice(0, 32)}`}
                  className="bg-neutral-50 border border-neutral-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-square bg-neutral-100">
                    <ResilientImage
                      src={src}
                      alt={`첨부 미리보기 ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {index === 0 && (
                      <span className="absolute top-1.5 left-1.5 px-2 py-0.5 text-[11px] font-semibold bg-neutral-900 text-white rounded-md">
                        대표
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleRemoveImage(index)}
                      aria-label={`사진 ${index + 1} 삭제`}
                      className="absolute top-1.5 right-1.5 p-1.5 bg-neutral-900/75 hover:bg-rose-600 text-white rounded-md transition-colors disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between px-2 py-1.5 border-t border-neutral-200 bg-white">
                    <button
                      type="button"
                      disabled={index === 0 || isSubmitting}
                      onClick={() => handleMoveImage(index, -1)}
                      aria-label="왼쪽으로 순서 이동"
                      className="p-1 text-neutral-600 hover:text-neutral-900 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-[11px] font-mono tabular-nums text-neutral-500">
                      {index + 1}번
                    </span>
                    <button
                      type="button"
                      disabled={index === images.length - 1 || isSubmitting}
                      onClick={() => handleMoveImage(index, 1)}
                      aria-label="오른쪽으로 순서 이동"
                      className="p-1 text-neutral-600 hover:text-neutral-900 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div
            className="px-4 py-2.5 text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-neutral-100">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="px-4 py-2.5 text-sm font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={isProcessingImages || isSubmitting}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>
              {isSubmitting
                ? '저장 중...'
                : isEditing
                  ? '수정 완료'
                  : '게시글 등록'}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
};
