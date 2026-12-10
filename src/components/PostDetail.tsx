import React from 'react';
import {
  ArrowLeft,
  Eye,
  Heart,
  Maximize2,
  MessageSquare,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Comment, Post, User } from '../types/board';
import { formatDateTime } from '../utils/dateUtils';
import { CommentSection } from './CommentSection';
import { ResilientImage } from './ResilientImage';

interface PostDetailProps {
  post: Post;
  images: string[];
  imagesLoading: boolean;
  comments: Comment[];
  isPostLiked: boolean;
  currentUser: User | null;
  onBackToList: () => void;
  onEditPost: () => void;
  onRequestDeletePost: () => void;
  onTogglePostLike: () => Promise<void>;
  onOpenLightbox: (index: number) => void;
  onRequireLogin: (reason: string) => void;
  onAddComment: (content: string, parentId?: string | null) => Promise<void>;
  onUpdateComment: (commentId: string, content: string) => Promise<void>;
  onRequestDeleteComment: (comment: Comment) => void;
  onToggleCommentLike: (comment: Comment) => Promise<void>;
}

export const PostDetail: React.FC<PostDetailProps> = ({
  post,
  images,
  imagesLoading,
  comments,
  isPostLiked,
  currentUser,
  onBackToList,
  onEditPost,
  onRequestDeletePost,
  onTogglePostLike,
  onOpenLightbox,
  onRequireLogin,
  onAddComment,
  onUpdateComment,
  onRequestDeleteComment,
  onToggleCommentLike,
}) => {
  const isAuthor = currentUser?.id === post.authorId;
  const activeCommentCount = comments.filter((c) => !c.isDeleted).length;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToList}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>목록으로</span>
        </button>

        {isAuthor && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEditPost}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-neutral-700 bg-white border border-neutral-200 hover:border-neutral-400 hover:text-neutral-900 rounded-lg transition-colors whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>수정</span>
            </button>
            <button
              type="button"
              onClick={onRequestDeletePost}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-rose-600 bg-white border border-neutral-200 hover:border-rose-300 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>삭제</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Post Article Card */}
      <article className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-8">
        <header className="space-y-3">
          <div className="text-xs font-mono tabular-nums text-neutral-400">
            No. {post.number}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 leading-snug text-balance break-words">
            {post.title}
          </h1>

          <div className="flex items-center flex-wrap gap-x-3 gap-y-1.5 text-xs sm:text-sm text-neutral-500 pt-1">
            <span className="font-semibold text-neutral-800">
              {post.authorNickname}
            </span>
            <span aria-hidden="true" className="text-neutral-300">
              ·
            </span>
            <time dateTime={post.createdAt} className="tabular-nums">
              {formatDateTime(post.createdAt)}
            </time>
            {post.updatedAt && (
              <>
                <span aria-hidden="true" className="text-neutral-300">
                  ·
                </span>
                <span className="text-neutral-400">수정됨</span>
              </>
            )}
            <span aria-hidden="true" className="text-neutral-300">
              ·
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Eye className="w-4 h-4 text-neutral-400" aria-hidden="true" />
              <span>조회 {post.views}</span>
            </span>
            <span aria-hidden="true" className="text-neutral-300">
              ·
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Heart className="w-4 h-4 text-neutral-400" aria-hidden="true" />
              <span>좋아요 {post.likesCount}</span>
            </span>
            <span aria-hidden="true" className="text-neutral-300">
              ·
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <MessageSquare className="w-4 h-4 text-neutral-400" aria-hidden="true" />
              <span>댓글 {activeCommentCount}</span>
            </span>
          </div>
        </header>

        <hr className="border-neutral-100 my-6" />

        {/* Body Prose */}
        <div className="text-[15px] sm:text-base leading-[1.75] text-neutral-800 whitespace-pre-wrap break-words">
          {post.content}
        </div>

        {/* Attached Image Gallery */}
        {imagesLoading ? (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="aspect-[4/3] rounded-xl bg-neutral-100 animate-pulse" />
          </div>
        ) : (
          images.length > 0 && (
            <div className="mt-8 space-y-3">
              <div
                className={`grid gap-3 ${
                  images.length === 1
                    ? 'grid-cols-1'
                    : 'grid-cols-1 sm:grid-cols-2'
                }`}
              >
                {images.map((src, index) => (
                  <button
                    key={`${index}-${src.slice(0, 28)}`}
                    type="button"
                    onClick={() => onOpenLightbox(index)}
                    aria-label={`첨부 이미지 ${index + 1} 크게 보기`}
                    className="group relative overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                  >
                    <ResilientImage
                      src={src}
                      alt={`${post.title} 첨부 사진 ${index + 1}`}
                      className={`w-full object-cover transition-transform duration-200 group-hover:scale-[1.02] ${
                        images.length === 1 ? 'max-h-[520px]' : 'aspect-[4/3]'
                      }`}
                    />
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-neutral-900/75 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                      <span>원본 보기</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )
        )}

        {/* Centered Like Button */}
        <div className="mt-10 pt-6 border-t border-neutral-100 flex justify-center">
          <button
            type="button"
            onClick={() => {
              if (!currentUser) {
                onRequireLogin('좋아요를 누르려면 로그인이 필요합니다.');
                return;
              }
              void onTogglePostLike();
            }}
            aria-pressed={isPostLiked}
            className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl border transition-all tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 ${
              isPostLiked
                ? 'bg-rose-50 border-rose-300 text-rose-600 shadow-xs'
                : 'bg-white border-neutral-300 text-neutral-800 hover:border-neutral-900 hover:bg-neutral-50'
            }`}
          >
            <Heart
              className={`w-4 h-4 transition-transform ${
                isPostLiked ? 'fill-rose-600 text-rose-600 scale-110' : 'text-neutral-500'
              }`}
              aria-hidden="true"
            />
            <span>좋아요</span>
            <span>{post.likesCount}</span>
          </button>
        </div>
      </article>

      {/* Comments & Replies */}
      <CommentSection
        comments={comments}
        currentUser={currentUser}
        onRequireLogin={onRequireLogin}
        onAddComment={onAddComment}
        onUpdateComment={onUpdateComment}
        onRequestDeleteComment={onRequestDeleteComment}
        onToggleCommentLike={onToggleCommentLike}
      />
    </div>
  );
};
