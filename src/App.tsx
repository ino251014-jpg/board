import { useEffect, useMemo, useState } from 'react';
import { ConfirmModal } from './components/ConfirmModal';
import { Header } from './components/Header';
import { ImageLightbox } from './components/ImageLightbox';
import { LoginModal } from './components/LoginModal';
import { PostDetail } from './components/PostDetail';
import { PostEditor } from './components/PostEditor';
import { PostList } from './components/PostList';
import { boardStorage } from './services/boardStorage';
import {
  BoardFilterTab,
  Comment,
  Post,
  PostInput,
  SortOption,
  User,
} from './types/board';

type ViewMode =
  | { type: 'list' }
  | { type: 'detail'; postId: string }
  | { type: 'create' }
  | { type: 'edit'; postId: string };

type DeleteTarget =
  | { kind: 'post'; postId: string }
  | { kind: 'comment'; postId: string; comment: Comment }
  | null;

const POSTS_PER_PAGE = 10;

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);

  const [view, setView] = useState<ViewMode>({ type: 'list' });

  // Detail subcollection states
  const [detailImages, setDetailImages] = useState<string[]>([]);
  const [detailImagesLoading, setDetailImagesLoading] = useState(false);
  const [detailComments, setDetailComments] = useState<Comment[]>([]);
  const [isPostLiked, setIsPostLiked] = useState(false);

  // List controls
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [activeTab, setActiveTab] = useState<BoardFilterTab>('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Modals & Lightbox
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginReason, setLoginReason] = useState<string | undefined>(undefined);
  const [pendingAfterLogin, setPendingAfterLogin] = useState<
    ((user: User) => void | Promise<void>) | null
  >(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsubscribe = boardStorage.subscribeAuth(({ authReady: ready, user }) => {
      setAuthReady(ready);
      setCurrentUser(user);
    });
    return unsubscribe;
  }, []);

  // Subscribe to public posts in Firestore
  useEffect(() => {
    setPostsLoading(true);
    const unsubscribe = boardStorage.subscribePosts((items) => {
      setPosts(items);
      setPostsLoading(false);
    });
    return unsubscribe;
  }, []);

  const activePostId =
    view.type === 'detail' || view.type === 'edit' ? view.postId : null;

  // Load images & post like status when entering detail/edit view
  useEffect(() => {
    if (!activePostId) {
      setDetailImages([]);
      setIsPostLiked(false);
      return;
    }

    let cancelled = false;
    setDetailImagesLoading(true);

    boardStorage
      .getPostImages(activePostId)
      .then((imgs) => {
        if (!cancelled) {
          setDetailImages(imgs.map((img) => img.dataUrl));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setDetailImagesLoading(false);
        }
      });

    if (authReady && currentUser) {
      boardStorage
        .hasUserLikedPost(activePostId, currentUser.id)
        .then((liked) => {
          if (!cancelled) setIsPostLiked(liked);
        });
    } else {
      setIsPostLiked(false);
    }

    return () => {
      cancelled = true;
    };
  }, [activePostId, authReady, currentUser]);

  // Subscribe to comments when viewing detail
  useEffect(() => {
    if (view.type !== 'detail') {
      setDetailComments([]);
      return;
    }
    const unsubscribe = boardStorage.subscribePostComments(
      view.postId,
      currentUser?.id ?? null,
      (comments) => {
        setDetailComments(comments);
      }
    );
    return unsubscribe;
  }, [view, currentUser]);

  // Increment view once per session when opening detail
  useEffect(() => {
    if (view.type !== 'detail' || !authReady) return;
    void boardStorage.incrementViewOncePerSession(view.postId);
  }, [view, authReady]);

  // Filter & Sort list
  const filteredAndSortedPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    let result = posts.filter((post) => {
      if (activeTab === 'photos' && post.imageCount === 0 && !post.thumbnail) {
        return false;
      }
      if (activeTab === 'popular' && post.likesCount < 1 && post.views < 10) {
        return false;
      }
      if (!query) return true;
      return (
        post.title.toLowerCase().includes(query) ||
        post.content.toLowerCase().includes(query) ||
        post.authorNickname.toLowerCase().includes(query)
      );
    });

    result = [...result].sort((a, b) => {
      if (sortBy === 'views') {
        if (b.views !== a.views) return b.views - a.views;
        return b.number - a.number;
      }
      if (sortBy === 'likes') {
        if (b.likesCount !== a.likesCount) return b.likesCount - a.likesCount;
        return b.number - a.number;
      }
      if (b.number !== a.number) return b.number - a.number;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return result;
  }, [posts, searchQuery, sortBy, activeTab]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedPosts.length / POSTS_PER_PAGE)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedPosts = useMemo(() => {
    const start = (currentPage - 1) * POSTS_PER_PAGE;
    return filteredAndSortedPosts.slice(start, start + POSTS_PER_PAGE);
  }, [filteredAndSortedPosts, currentPage]);

  const activePost = useMemo(() => {
    if (!activePostId) return null;
    return posts.find((p) => p.id === activePostId) ?? null;
  }, [posts, activePostId]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Auth helpers
  const openLoginModal = (
    reason?: string,
    onAuthenticated?: (user: User) => void | Promise<void>
  ) => {
    setLoginReason(reason);
    setPendingAfterLogin(() => onAuthenticated ?? null);
    setLoginModalOpen(true);
  };

  const handleGoogleLogin = async () => {
    const user = await boardStorage.signInWithGoogle();
    setLoginModalOpen(false);
    setLoginReason(undefined);
    if (pendingAfterLogin) {
      const action = pendingAfterLogin;
      setPendingAfterLogin(null);
      await action(user);
    }
  };

  const handleLogout = async () => {
    await boardStorage.logout();
    if (view.type === 'create' || view.type === 'edit') {
      setView({ type: 'list' });
    }
  };

  // Navigation & Post Actions
  const handleGoHome = () => {
    setActiveTab('all');
    setSearchQuery('');
    setCurrentPage(1);
    setView({ type: 'list' });
    scrollToTop();
  };

  const handleSelectTab = (tab: BoardFilterTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setView({ type: 'list' });
    scrollToTop();
  };

  const handleSelectPost = (postId: string) => {
    setLightboxIndex(null);
    setView({ type: 'detail', postId });
    scrollToTop();
  };

  const handleClickWrite = () => {
    if (!currentUser) {
      openLoginModal('게시글을 작성하려면 로그인이 필요합니다.', () => {
        setView({ type: 'create' });
        scrollToTop();
      });
      return;
    }
    setView({ type: 'create' });
    scrollToTop();
  };

  const runSeedSamples = async (user: User) => {
    setIsSeeding(true);
    try {
      await boardStorage.seedSamplePosts(user);
    } finally {
      setIsSeeding(false);
    }
  };

  const handleSeedSamplePosts = () => {
    if (!currentUser) {
      openLoginModal('샘플 게시글을 등록하려면 로그인이 필요합니다.', (user) =>
        runSeedSamples(user)
      );
      return;
    }
    void runSeedSamples(currentUser);
  };

  const handleCreatePost = async (input: PostInput) => {
    if (!currentUser) return;
    const postId = await boardStorage.createPost(input, currentUser);
    setActiveTab('all');
    setSearchQuery('');
    setCurrentPage(1);
    setView({ type: 'detail', postId });
    scrollToTop();
  };

  const handleUpdatePost = async (postId: string, input: PostInput) => {
    if (!currentUser) return;
    await boardStorage.updatePost(postId, input, currentUser);
    setDetailImages(input.images);
    setView({ type: 'detail', postId });
    scrollToTop();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !currentUser) return;
    const target = deleteTarget;
    setDeleteTarget(null);

    if (target.kind === 'post') {
      await boardStorage.deletePost(target.postId);
      setView({ type: 'list' });
      scrollToTop();
    } else if (target.kind === 'comment') {
      await boardStorage.deleteComment(
        target.postId,
        target.comment,
        detailComments
      );
    }
  };

  const handleTogglePostLike = async (postId: string) => {
    if (!currentUser) {
      openLoginModal('좋아요를 누르려면 로그인이 필요합니다.');
      return;
    }
    const nextLiked = await boardStorage.togglePostLike(
      postId,
      isPostLiked,
      currentUser
    );
    setIsPostLiked(nextLiked);
  };

  const handleAddComment = async (
    postId: string,
    content: string,
    parentId: string | null = null
  ) => {
    if (!currentUser) {
      openLoginModal('댓글을 작성하려면 로그인이 필요합니다.');
      return;
    }
    await boardStorage.addComment(postId, content, currentUser, parentId);
  };

  const handleUpdateComment = async (
    postId: string,
    commentId: string,
    content: string
  ) => {
    if (!currentUser) return;
    await boardStorage.updateComment(postId, commentId, content);
  };

  const handleToggleCommentLike = async (postId: string, comment: Comment) => {
    if (!currentUser) {
      openLoginModal('좋아요를 누르려면 로그인이 필요합니다.');
      return;
    }
    await boardStorage.toggleCommentLike(
      postId,
      comment.id,
      Boolean(comment.isLiked),
      currentUser
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 text-neutral-900">
      <Header
        currentUser={currentUser}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onGoHome={handleGoHome}
        onOpenLogin={() => openLoginModal()}
        onLogout={() => void handleLogout()}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-9">
        {view.type === 'list' && (
          <PostList
            posts={paginatedPosts}
            isLoading={postsLoading}
            isSeeding={isSeeding}
            totalFilteredCount={filteredAndSortedPosts.length}
            searchQuery={searchQuery}
            sortBy={sortBy}
            activeTab={activeTab}
            currentPage={currentPage}
            totalPages={totalPages}
            onSearchChange={(val) => {
              setSearchQuery(val);
              setCurrentPage(1);
            }}
            onSortChange={(sort) => {
              setSortBy(sort);
              setCurrentPage(1);
            }}
            onTabChange={handleSelectTab}
            onPageChange={(page) => {
              setCurrentPage(page);
              scrollToTop();
            }}
            onSelectPost={handleSelectPost}
            onClickWrite={handleClickWrite}
            onSeedSamplePosts={handleSeedSamplePosts}
          />
        )}

        {view.type === 'create' && currentUser && (
          <PostEditor
            onCancel={() => {
              setView({ type: 'list' });
              scrollToTop();
            }}
            onSubmit={handleCreatePost}
          />
        )}

        {view.type === 'edit' && activePost && currentUser && (
          <PostEditor
            initialPost={activePost}
            initialImages={detailImages}
            onCancel={() => {
              setView({ type: 'detail', postId: activePost.id });
              scrollToTop();
            }}
            onSubmit={(input) => handleUpdatePost(activePost.id, input)}
          />
        )}

        {view.type === 'detail' && activePost && (
          <PostDetail
            post={activePost}
            images={detailImages}
            imagesLoading={detailImagesLoading}
            comments={detailComments}
            isPostLiked={isPostLiked}
            currentUser={currentUser}
            onBackToList={() => {
              setView({ type: 'list' });
              scrollToTop();
            }}
            onEditPost={() => {
              if (!currentUser || currentUser.id !== activePost.authorId) return;
              setView({ type: 'edit', postId: activePost.id });
              scrollToTop();
            }}
            onRequestDeletePost={() =>
              setDeleteTarget({ kind: 'post', postId: activePost.id })
            }
            onTogglePostLike={() => handleTogglePostLike(activePost.id)}
            onOpenLightbox={(index) => setLightboxIndex(index)}
            onRequireLogin={(reason) => openLoginModal(reason)}
            onAddComment={(content, parentId) =>
              handleAddComment(activePost.id, content, parentId)
            }
            onUpdateComment={(commentId, content) =>
              handleUpdateComment(activePost.id, commentId, content)
            }
            onRequestDeleteComment={(comment) =>
              setDeleteTarget({
                kind: 'comment',
                postId: activePost.id,
                comment,
              })
            }
            onToggleCommentLike={(comment) =>
              handleToggleCommentLike(activePost.id, comment)
            }
          />
        )}

        {(view.type === 'detail' || view.type === 'edit') &&
          !activePost &&
          !postsLoading && (
            <div className="bg-white border border-neutral-200 rounded-2xl p-12 text-center space-y-4">
              <p className="text-sm font-medium text-neutral-700">
                요청하신 게시글을 찾을 수 없습니다.
              </p>
              <button
                type="button"
                onClick={handleGoHome}
                className="px-4 py-2 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg transition-colors"
              >
                목록으로 돌아가기
              </button>
            </div>
          )}
      </main>

      <footer className="border-t border-neutral-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500">
          <span>모노보드 · 미니멀 커뮤니티 게시판</span>
          <span>Firebase Cloud Firestore로 실시간 동기화됩니다.</span>
        </div>
      </footer>

      <LoginModal
        isOpen={loginModalOpen}
        reasonMessage={loginReason}
        onClose={() => {
          setLoginModalOpen(false);
          setLoginReason(undefined);
          setPendingAfterLogin(null);
        }}
        onGoogleLogin={handleGoogleLogin}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'post' ? '게시글 삭제' : '댓글 삭제'}
        message={
          deleteTarget?.kind === 'post'
            ? '이 게시글을 정말 삭제하시겠습니까? 삭제 후에는 복구할 수 없습니다.'
            : '이 댓글을 삭제하시겠습니까? 답글이 있는 댓글은 삭제 안내 문구로 표시됩니다.'
        }
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      {view.type === 'detail' && activePost && (
        <ImageLightbox
          images={detailImages}
          activeIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={(next) => setLightboxIndex(next)}
        />
      )}
    </div>
  );
}

export default App;
