import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Image as ImageIcon,
  Loader2,
  PenSquare,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { BoardFilterTab, Post, SortOption } from '../types/board';
import { formatDateTime } from '../utils/dateUtils';
import { ResilientImage } from './ResilientImage';

interface PostListProps {
  posts: Post[];
  isLoading: boolean;
  isSeeding: boolean;
  totalFilteredCount: number;
  searchQuery: string;
  sortBy: SortOption;
  activeTab: BoardFilterTab;
  currentPage: number;
  totalPages: number;
  onSearchChange: (value: string) => void;
  onSortChange: (sort: SortOption) => void;
  onTabChange: (tab: BoardFilterTab) => void;
  onPageChange: (page: number) => void;
  onSelectPost: (postId: string) => void;
  onClickWrite: () => void;
  onSeedSamplePosts: () => void;
}

export const PostList: React.FC<PostListProps> = ({
  posts,
  isLoading,
  isSeeding,
  totalFilteredCount,
  searchQuery,
  sortBy,
  activeTab,
  currentPage,
  totalPages,
  onSearchChange,
  onSortChange,
  onTabChange,
  onPageChange,
  onSelectPost,
  onClickWrite,
  onSeedSamplePosts,
}) => {
  const sortOptions: { id: SortOption; label: string }[] = [
    { id: 'latest', label: '최신순' },
    { id: 'views', label: '조회수순' },
    { id: 'likes', label: '좋아요순' },
  ];

  const filterTabs: { id: BoardFilterTab; label: string }[] = [
    { id: 'all', label: '전체 글' },
    { id: 'photos', label: '사진 게시글' },
    { id: 'popular', label: '인기 글' },
  ];

  return (
    <section className="space-y-5">
      {/* Top Heading & Write CTA */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900">
            게시글 목록
          </h1>
          <span className="text-xs sm:text-sm text-neutral-500 tabular-nums whitespace-nowrap">
            총 {totalFilteredCount}건
          </span>
        </div>

        <button
          type="button"
          onClick={onClickWrite}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
        >
          <PenSquare className="w-4 h-4" aria-hidden="true" />
          <span>글쓰기</span>
        </button>
      </div>

      {/* Mobile Filter Tabs */}
      <div className="flex md:hidden items-center gap-1 p-1 bg-neutral-100 rounded-lg">
        {filterTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Sort Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white border border-neutral-200 rounded-xl p-3">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="제목, 본문, 작성자로 검색"
            aria-label="게시글 검색"
            className="w-full pl-9 pr-8 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-neutral-900 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="검색어 지우기"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-neutral-400 hover:text-neutral-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg shrink-0"
          role="tablist"
          aria-label="정렬 기준"
        >
          {sortOptions.map((option) => {
            const active = sortBy === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSortChange(option.id)}
                className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-neutral-900 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="space-y-3" aria-label="게시글 불러오는 중">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-2.5 animate-pulse"
            >
              <div className="h-5 w-2/3 bg-neutral-100 rounded" />
              <div className="h-4 w-full bg-neutral-100 rounded" />
              <div className="h-3.5 w-1/3 bg-neutral-100 rounded" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-xl py-16 px-6 text-center space-y-4">
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-neutral-700">
              {searchQuery.trim()
                ? `'${searchQuery.trim()}'에 해당하는 게시글이 없습니다.`
                : '등록된 게시글이 없습니다.'}
            </p>
            <p className="text-xs text-neutral-500">
              {searchQuery.trim()
                ? '다른 검색어로 다시 시도하거나 검색어를 초기화해 주세요.'
                : '첫 번째 이야기를 작성하거나 샘플 게시글을 불러와 보세요.'}
            </p>
          </div>
          {searchQuery.trim() ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="inline-flex items-center px-4 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
            >
              검색 초기화
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onClickWrite}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg transition-colors"
              >
                <PenSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>첫 글 작성하기</span>
              </button>
              {activeTab === 'all' && (
                <button
                  type="button"
                  disabled={isSeeding}
                  onClick={onSeedSamplePosts}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  {isSeeding ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{isSeeding ? '샘플 등록 중...' : '샘플 게시글 채우기'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => {
            const hasImages = post.imageCount > 0 || Boolean(post.thumbnail);

            return (
              <article
                key={post.id}
                onClick={() => onSelectPost(post.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPost(post.id);
                  }
                }}
                tabIndex={0}
                role="button"
                className="group bg-white border border-neutral-200 hover:border-neutral-400 rounded-xl p-4 sm:p-5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    {/* Number + Title + Comment Badge + Image Icon */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono tabular-nums text-neutral-400 shrink-0">
                        #{post.number}
                      </span>
                      <h2 className="text-base sm:text-[17px] font-semibold text-neutral-900 group-hover:text-neutral-700 transition-colors break-words">
                        {post.title}
                      </h2>
                      {post.commentsCount > 0 && (
                        <span
                          className="text-xs font-semibold tabular-nums text-neutral-600 shrink-0"
                          aria-label={`댓글 ${post.commentsCount}개`}
                        >
                          [{post.commentsCount}]
                        </span>
                      )}
                      {hasImages && (
                        <ImageIcon
                          className="w-4 h-4 text-neutral-400 shrink-0"
                          aria-label="이미지 첨부됨"
                        />
                      )}
                    </div>

                    {/* Subtle 1-line summary */}
                    <p className="text-sm text-neutral-500 line-clamp-1">
                      {post.content.replace(/\s+/g, ' ').trim()}
                    </p>

                    {/* Clean Unboxed Metadata */}
                    <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-neutral-500 pt-0.5">
                      <span className="font-medium text-neutral-700">
                        {post.authorNickname}
                      </span>
                      <span aria-hidden="true" className="text-neutral-300">
                        ·
                      </span>
                      <time dateTime={post.createdAt} className="tabular-nums">
                        {formatDateTime(post.createdAt)}
                      </time>
                      <span aria-hidden="true" className="text-neutral-300">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Eye className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
                        <span>{post.views}</span>
                      </span>
                      <span aria-hidden="true" className="text-neutral-300">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Heart className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
                        <span>{post.likesCount}</span>
                      </span>
                    </div>
                  </div>

                  {/* Right Square Thumbnail */}
                  {post.thumbnail && (
                    <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-neutral-200 bg-neutral-100 shrink-0">
                      <ResilientImage
                        src={post.thumbnail}
                        alt={`${post.title} 대표 썸네일`}
                        className="w-full h-full object-cover"
                      />
                      {post.imageCount > 1 && (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 text-[10px] font-mono tabular-nums font-medium text-white bg-neutral-900/75 rounded">
                          +{post.imageCount - 1}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          className="flex items-center justify-center gap-1.5 pt-3"
          aria-label="페이지 이동"
        >
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label="이전 페이지"
            className="p-2 rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => {
            const isCurrent = page === currentPage;
            return (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`min-w-[36px] h-9 px-2.5 text-sm font-medium tabular-nums rounded-lg transition-colors ${
                  isCurrent
                    ? 'bg-neutral-900 text-white'
                    : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                {page}
              </button>
            );
          })}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label="다음 페이지"
            className="p-2 rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      )}
    </section>
  );
};
