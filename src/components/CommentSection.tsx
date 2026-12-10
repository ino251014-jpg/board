import React, { useState } from 'react';
import { CornerDownRight, Heart, Pencil, Trash2 } from 'lucide-react';
import { Comment } from '../types/board';
import { formatDateTime } from '../utils/dateUtils';

interface CommentSectionProps {
  comments: Comment[];
  visitorId: string;
  defaultNickname: string;
  onNicknameChange: (nickname: string) => void;
  onAddComment: (
    content: string,
    nickname: string,
    parentId?: string | null
  ) => Promise<void>;
  onUpdateComment: (commentId: string, content: string) => Promise<void>;
  onRequestDeleteComment: (comment: Comment) => void;
  onToggleCommentLike: (comment: Comment) => Promise<void>;
}

export const CommentSection: React.FC<CommentSectionProps> = ({
  comments,
  visitorId,
  defaultNickname,
  onNicknameChange,
  onAddComment,
  onUpdateComment,
  onRequestDeleteComment,
  onToggleCommentLike,
}) => {
  const [nickname, setNickname] = useState(defaultNickname);
  const [newComment, setNewComment] = useState('');
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const parentComments = comments.filter((c) => c.parentId === null);
  const getReplies = (parentId: string) =>
    comments.filter((c) => c.parentId === parentId);
  const activeCount = comments.filter((c) => !c.isDeleted).length;

  const handleNicknameInput = (val: string) => {
    setNickname(val);
    onNicknameChange(val);
  };

  const handleCreateComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || isBusy) return;
    setIsBusy(true);
    try {
      await onAddComment(newComment.trim(), nickname.trim() || '익명', null);
      setNewComment('');
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenReply = (parentId: string) => {
    if (replyTargetId === parentId) {
      setReplyTargetId(null);
      setReplyText('');
    } else {
      setReplyTargetId(parentId);
      setReplyText('');
      setEditingId(null);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!replyText.trim() || isBusy) return;
    setIsBusy(true);
    try {
      await onAddComment(replyText.trim(), nickname.trim() || '익명', parentId);
      setReplyTargetId(null);
      setReplyText('');
    } finally {
      setIsBusy(false);
    }
  };

  const handleStartEdit = (comment: Comment) => {
    setEditingId(comment.id);
    setEditingText(comment.content);
    setReplyTargetId(null);
  };

  const handleSaveEdit = async (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!editingText.trim() || isBusy) return;
    setIsBusy(true);
    try {
      await onUpdateComment(commentId, editingText.trim());
      setEditingId(null);
      setEditingText('');
    } finally {
      setIsBusy(false);
    }
  };

  const renderCommentActions = (comment: Comment, isParent: boolean) => {
    const isLiked = Boolean(comment.isLiked);
    const isAuthor = visitorId === comment.authorId;

    return (
      <div className="flex items-center flex-wrap gap-2 pt-2">
        <button
          type="button"
          onClick={() => void onToggleCommentLike(comment)}
          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors tabular-nums ${
            isLiked
              ? 'bg-rose-50 border-rose-200 text-rose-600'
              : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900'
          }`}
        >
          <Heart
            className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-600 text-rose-600' : ''}`}
            aria-hidden="true"
          />
          <span>좋아요</span>
          <span>{comment.likesCount}</span>
        </button>

        {isParent && (
          <button
            type="button"
            onClick={() => handleOpenReply(comment.id)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
              replyTargetId === comment.id
                ? 'bg-neutral-900 border-neutral-900 text-white'
                : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900'
            }`}
          >
            <CornerDownRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>답글</span>
          </button>
        )}

        {isAuthor && (
          <div className="inline-flex items-center gap-1 ml-auto">
            <button
              type="button"
              onClick={() => handleStartEdit(comment)}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-md transition-colors"
            >
              <Pencil className="w-3 h-3" aria-hidden="true" />
              <span>수정</span>
            </button>
            <button
              type="button"
              onClick={() => onRequestDeleteComment(comment)}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-neutral-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
              <span>삭제</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-8 space-y-6"
      aria-label="댓글 영역"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base sm:text-lg font-bold text-neutral-900">
          댓글 <span className="tabular-nums text-neutral-500 font-semibold">{activeCount}</span>
        </h2>
      </div>

      {/* Main Comment Composer */}
      <form onSubmit={handleCreateComment} className="space-y-2.5">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          maxLength={2000}
          rows={3}
          placeholder="댓글을 자유롭게 남겨보세요."
          className="w-full px-4 py-3 text-sm bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 transition-colors resize-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label
              htmlFor="comment-nickname"
              className="text-xs font-medium text-neutral-500 shrink-0"
            >
              닉네임
            </label>
            <input
              id="comment-nickname"
              type="text"
              value={nickname}
              onChange={(e) => handleNicknameInput(e.target.value)}
              maxLength={24}
              placeholder="익명"
              className="w-36 px-3 py-1.5 text-xs bg-white border border-neutral-200 rounded-lg text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isBusy || !newComment.trim()}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            댓글 등록
          </button>
        </div>
      </form>

      {/* Comment List */}
      {parentComments.length === 0 ? (
        <div className="py-8 text-center border-t border-neutral-100">
          <p className="text-sm text-neutral-500">
            아직 등록된 댓글이 없습니다. 첫 댓글을 작성해 보세요.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-neutral-100 border-t border-neutral-100">
          {parentComments.map((comment) => {
            const replies = getReplies(comment.id);
            const isEditing = editingId === comment.id;

            return (
              <div key={comment.id} className="py-5 first:pt-5 last:pb-1">
                {/* Parent Comment */}
                {comment.isDeleted ? (
                  <p className="text-sm text-neutral-400 italic">
                    삭제된 댓글입니다.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="font-semibold text-neutral-900 text-sm">
                        {comment.authorNickname}
                      </span>
                      <span aria-hidden="true" className="text-neutral-300">
                        ·
                      </span>
                      <time dateTime={comment.createdAt} className="tabular-nums">
                        {formatDateTime(comment.createdAt)}
                      </time>
                      {comment.updatedAt && (
                        <>
                          <span aria-hidden="true" className="text-neutral-300">
                            ·
                          </span>
                          <span className="text-neutral-400">수정됨</span>
                        </>
                      )}
                    </div>

                    {isEditing ? (
                      <form
                        onSubmit={(e) => handleSaveEdit(e, comment.id)}
                        className="space-y-2 pt-1"
                      >
                        <textarea
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          maxLength={2000}
                          rows={3}
                          autoFocus
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg text-neutral-900 focus:outline-none focus:border-neutral-900"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditingText('');
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-md"
                          >
                            취소
                          </button>
                          <button
                            type="submit"
                            disabled={isBusy || !editingText.trim()}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-md disabled:opacity-40"
                          >
                            저장
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <p className="text-sm text-neutral-800 leading-relaxed whitespace-pre-wrap break-words">
                          {comment.content}
                        </p>
                        {renderCommentActions(comment, true)}
                      </>
                    )}
                  </div>
                )}

                {/* Inline Reply Composer */}
                {replyTargetId === comment.id && (
                  <form
                    onSubmit={(e) => handleSubmitReply(e, comment.id)}
                    className="mt-4 pl-4 sm:pl-7 flex items-start gap-2"
                  >
                    <span
                      className="text-neutral-400 font-mono select-none pt-2 shrink-0"
                      aria-hidden="true"
                    >
                      └
                    </span>
                    <div className="flex-1 space-y-2">
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        maxLength={2000}
                        rows={2}
                        autoFocus
                        placeholder={`${comment.authorNickname}님에게 답글 작성...`}
                        className="w-full px-3.5 py-2.5 text-sm bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 resize-none"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyTargetId(null);
                            setReplyText('');
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-md"
                        >
                          취소
                        </button>
                        <button
                          type="submit"
                          disabled={isBusy || !replyText.trim()}
                          className="px-3.5 py-1.5 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-md disabled:opacity-40"
                        >
                          답글 등록
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* Child Replies */}
                {replies.length > 0 && (
                  <div className="mt-4 pl-4 sm:pl-7 space-y-4">
                    {replies.map((reply) => {
                      const isEditingReply = editingId === reply.id;
                      return (
                        <div key={reply.id} className="flex items-start gap-2.5">
                          <span
                            className="text-neutral-400 font-mono select-none pt-0.5 shrink-0"
                            aria-hidden="true"
                          >
                            └
                          </span>
                          <div className="flex-1 min-w-0 bg-neutral-50/80 border border-neutral-200/80 rounded-xl p-3.5 sm:p-4 space-y-1.5">
                            <div className="flex items-center gap-2 text-xs text-neutral-500">
                              <span className="font-semibold text-neutral-900 text-sm">
                                {reply.authorNickname}
                              </span>
                              <span aria-hidden="true" className="text-neutral-300">
                                ·
                              </span>
                              <time dateTime={reply.createdAt} className="tabular-nums">
                                {formatDateTime(reply.createdAt)}
                              </time>
                              {reply.updatedAt && (
                                <>
                                  <span aria-hidden="true" className="text-neutral-300">
                                    ·
                                  </span>
                                  <span className="text-neutral-400">수정됨</span>
                                </>
                              )}
                            </div>

                            {isEditingReply ? (
                              <form
                                onSubmit={(e) => handleSaveEdit(e, reply.id)}
                                className="space-y-2 pt-1"
                              >
                                <textarea
                                  value={editingText}
                                  onChange={(e) => setEditingText(e.target.value)}
                                  maxLength={2000}
                                  rows={2}
                                  autoFocus
                                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-lg text-neutral-900 focus:outline-none focus:border-neutral-900"
                                />
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingId(null);
                                      setEditingText('');
                                    }}
                                    className="px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-200/70 hover:bg-neutral-200 rounded-md"
                                  >
                                    취소
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={isBusy || !editingText.trim()}
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-md disabled:opacity-40"
                                  >
                                    저장
                                  </button>
                                </div>
                              </form>
                            ) : (
                              <>
                                <p className="text-sm text-neutral-800 leading-relaxed whitespace-pre-wrap break-words">
                                  {reply.content}
                                </p>
                                {renderCommentActions(reply, false)}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
