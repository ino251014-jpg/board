import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Comment,
  Post,
  PostImageItem,
  PostInput,
  VisitorIdentity,
} from '../types/board';
import { createThumbnailFromSource } from '../utils/imageUtils';
import ceramicPourOverImg from '../assets/images/ceramic_pour_over_1796884670337.jpg';
import concreteGalleryImg from '../assets/images/concrete_gallery_light_1796884671353.jpg';
import minimalDeskImg from '../assets/images/minimal_desk_workspace_1796884669796.jpg';

const STORAGE_KEYS = {
  VISITOR_ID: 'monoboard_visitor_id_v1',
  NICKNAME: 'monoboard_nickname_v1',
  VIEWED_SESSION: 'monoboard_viewed_posts_session_v2',
} as const;

function createRandomVisitorId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `vis_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `vis_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function getViewedSessionIds(): Set<string> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.VIEWED_SESSION);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function markViewedInSession(postId: string): void {
  try {
    const set = getViewedSessionIds();
    set.add(postId);
    sessionStorage.setItem(STORAGE_KEYS.VIEWED_SESSION, JSON.stringify([...set]));
  } catch {
    // Ignore restricted sessionStorage errors
  }
}

export const boardStorage = {
  // ---- Local Visitor Identity (No Login Required) ----
  getVisitorIdentity(): VisitorIdentity {
    let id = '';
    let nickname = '익명';
    try {
      id = localStorage.getItem(STORAGE_KEYS.VISITOR_ID) || '';
      if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
        id = createRandomVisitorId();
        localStorage.setItem(STORAGE_KEYS.VISITOR_ID, id);
      }
      const savedNick = localStorage.getItem(STORAGE_KEYS.NICKNAME);
      if (savedNick && savedNick.trim()) {
        nickname = savedNick.trim().slice(0, 50);
      }
    } catch {
      id = id || createRandomVisitorId();
    }
    return { id, nickname };
  },

  saveNickname(nickname: string): string {
    const clean = (nickname.trim() || '익명').slice(0, 50);
    try {
      localStorage.setItem(STORAGE_KEYS.NICKNAME, clean);
    } catch {
      // Ignore storage errors
    }
    return clean;
  },

  // ---- Posts Real-Time List ----
  subscribePosts(onData: (posts: Post[]) => void): () => void {
    const path = 'posts';
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(100)
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const items: Post[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            number: typeof data.number === 'number' ? data.number : 0,
            title: String(data.title ?? ''),
            content: String(data.content ?? ''),
            authorId: String(data.authorId ?? ''),
            authorNickname: String(data.authorNickname ?? '익명'),
            createdAt: timestampToIso(data.createdAt),
            updatedAt: data.updatedAt ? timestampToIso(data.updatedAt) : undefined,
            views: typeof data.views === 'number' ? data.views : 0,
            likesCount: typeof data.likesCount === 'number' ? data.likesCount : 0,
            commentsCount:
              typeof data.commentsCount === 'number' ? data.commentsCount : 0,
            thumbnail: String(data.thumbnail ?? ''),
            imageCount: typeof data.imageCount === 'number' ? data.imageCount : 0,
          };
        });
        onData(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ---- Post Detail Data (Images, Live Comments, Visitor Likes) ----
  async getPostImages(postId: string): Promise<PostImageItem[]> {
    const path = `posts/${postId}/images`;
    try {
      const q = query(
        collection(db, 'posts', postId, 'images'),
        where('visibility', '==', 'public'),
        limit(5)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            index: typeof data.index === 'number' ? data.index : 0,
            dataUrl: String(data.dataUrl ?? ''),
          };
        })
        .sort((a, b) => a.index - b.index);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async hasVisitorLikedPost(postId: string, visitorId: string): Promise<boolean> {
    const path = `posts/${postId}/likes/${visitorId}`;
    try {
      const snap = await getDoc(doc(db, 'posts', postId, 'likes', visitorId));
      return snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  subscribePostComments(
    postId: string,
    visitorId: string,
    onData: (comments: Comment[]) => void
  ): () => void {
    const path = `posts/${postId}/comments`;
    const q = query(
      collection(db, 'posts', postId, 'comments'),
      where('visibility', '==', 'public'),
      limit(200)
    );

    return onSnapshot(
      q,
      async (snapshot) => {
        const rawComments: Comment[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              postId: String(data.postId ?? postId),
              parentId: data.parentId ? String(data.parentId) : null,
              authorId: String(data.authorId ?? ''),
              authorNickname: String(data.authorNickname ?? '익명'),
              content: String(data.content ?? ''),
              createdAt: timestampToIso(data.createdAt),
              updatedAt: data.updatedAt
                ? timestampToIso(data.updatedAt)
                : undefined,
              likesCount:
                typeof data.likesCount === 'number' ? data.likesCount : 0,
              isDeleted: Boolean(data.isDeleted),
              isLiked: false,
            };
          })
          .sort(
            (a, b) =>
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );

        if (visitorId && rawComments.length > 0) {
          try {
            const likedStatuses = await Promise.all(
              rawComments.map(async (c) => {
                if (c.isDeleted) return false;
                const likeSnap = await getDoc(
                  doc(
                    db,
                    'posts',
                    postId,
                    'comments',
                    c.id,
                    'likes',
                    visitorId
                  )
                );
                return likeSnap.exists();
              })
            );
            rawComments.forEach((c, idx) => {
              c.isLiked = likedStatuses[idx];
            });
          } catch (error) {
            handleFirestoreError(
              error,
              OperationType.GET,
              `posts/${postId}/comments/*/likes/${visitorId}`
            );
          }
        }

        onData(rawComments);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
  },

  // ---- Post Mutations ----
  async createPost(input: PostInput, visitorId: string): Promise<string> {
    const title = input.title.trim().slice(0, 120);
    const content = input.content.trim().slice(0, 10000);
    const authorNickname = this.saveNickname(input.authorNickname);
    const images = input.images.slice(0, 5);

    if (!title || !content) {
      throw new Error('제목과 본문을 입력해 주세요.');
    }

    const thumbnail = images[0]
      ? (await createThumbnailFromSource(images[0])).slice(0, 150000)
      : '';

    const metaRef = doc(db, 'meta', 'boardStats');
    let metaSnap;
    try {
      metaSnap = await getDoc(metaRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'meta/boardStats');
    }

    const batch = writeBatch(db);
    let nextNumber = 1;

    if (!metaSnap.exists()) {
      batch.set(metaRef, {
        lastPostNumber: 1,
        seeded: false,
        updatedAt: serverTimestamp(),
      });
    } else {
      const currentLast = Number(metaSnap.data().lastPostNumber ?? 0);
      nextNumber = currentLast + 1;
      batch.update(metaRef, {
        lastPostNumber: nextNumber,
        updatedAt: serverTimestamp(),
      });
    }

    const postRef = doc(collection(db, 'posts'));
    batch.set(postRef, {
      number: nextNumber,
      title,
      content,
      authorId: visitorId,
      authorNickname,
      visibility: 'public',
      thumbnail,
      imageCount: images.length,
      views: 0,
      likesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp(),
    });

    images.forEach((dataUrl, index) => {
      const imgRef = doc(collection(db, 'posts', postRef.id, 'images'));
      batch.set(imgRef, {
        postId: postRef.id,
        authorId: visitorId,
        index,
        dataUrl: dataUrl.slice(0, 450000),
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
    });

    try {
      await batch.commit();
      return postRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `posts/${postRef.id}`);
    }
  },

  async updatePost(
    postId: string,
    input: PostInput,
    visitorId: string
  ): Promise<void> {
    const title = input.title.trim().slice(0, 120);
    const content = input.content.trim().slice(0, 10000);
    const authorNickname = this.saveNickname(input.authorNickname);
    const images = input.images.slice(0, 5);

    if (!title || !content) {
      throw new Error('제목과 본문을 입력해 주세요.');
    }

    const thumbnail = images[0]
      ? (await createThumbnailFromSource(images[0])).slice(0, 150000)
      : '';

    const existingImages = await this.getPostImages(postId);
    const batch = writeBatch(db);

    batch.update(doc(db, 'posts', postId), {
      title,
      content,
      authorNickname,
      thumbnail,
      imageCount: images.length,
      updatedAt: serverTimestamp(),
    });

    existingImages.forEach((img) => {
      batch.delete(doc(db, 'posts', postId, 'images', img.id));
    });

    images.forEach((dataUrl, index) => {
      const imgRef = doc(collection(db, 'posts', postId, 'images'));
      batch.set(imgRef, {
        postId,
        authorId: visitorId,
        index,
        dataUrl: dataUrl.slice(0, 450000),
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
    }
  },

  async deletePost(postId: string): Promise<void> {
    try {
      const [imagesSnap, commentsSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'posts', postId, 'images'),
            where('visibility', '==', 'public'),
            limit(10)
          )
        ),
        getDocs(
          query(
            collection(db, 'posts', postId, 'comments'),
            where('visibility', '==', 'public'),
            limit(200)
          )
        ),
      ]);

      const batch = writeBatch(db);
      imagesSnap.docs.forEach((d) => batch.delete(d.ref));
      commentsSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, 'posts', postId));

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
    }
  },

  async incrementViewOncePerSession(postId: string): Promise<void> {
    const viewed = getViewedSessionIds();
    if (viewed.has(postId)) return;

    markViewedInSession(postId);

    try {
      await updateDoc(doc(db, 'posts', postId), {
        views: increment(1),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
    }
  },

  async togglePostLike(
    postId: string,
    currentlyLiked: boolean,
    visitorId: string
  ): Promise<boolean> {
    const batch = writeBatch(db);
    const postRef = doc(db, 'posts', postId);
    const likeRef = doc(db, 'posts', postId, 'likes', visitorId);

    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(postRef, { likesCount: increment(-1) });
    } else {
      batch.set(likeRef, {
        userId: visitorId,
        createdAt: serverTimestamp(),
      });
      batch.update(postRef, { likesCount: increment(1) });
    }

    try {
      await batch.commit();
      return !currentlyLiked;
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `posts/${postId}/likes/${visitorId}`
      );
    }
  },

  // ---- Comment & Reply Mutations ----
  async addComment(
    postId: string,
    content: string,
    visitorId: string,
    nickname: string,
    parentId: string | null = null
  ): Promise<void> {
    const trimmed = content.trim().slice(0, 2000);
    if (!trimmed) return;
    const authorNickname = this.saveNickname(nickname);

    const batch = writeBatch(db);
    const postRef = doc(db, 'posts', postId);
    const commentRef = doc(collection(db, 'posts', postId, 'comments'));

    batch.set(commentRef, {
      postId,
      parentId,
      authorId: visitorId,
      authorNickname,
      content: trimmed,
      likesCount: 0,
      isDeleted: false,
      visibility: 'public',
      createdAt: serverTimestamp(),
    });

    batch.update(postRef, {
      commentsCount: increment(1),
      lastCommentId: commentRef.id,
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `posts/${postId}/comments/${commentRef.id}`
      );
    }
  },

  async updateComment(
    postId: string,
    commentId: string,
    content: string
  ): Promise<void> {
    const trimmed = content.trim().slice(0, 2000);
    if (!trimmed) return;

    try {
      await updateDoc(doc(db, 'posts', postId, 'comments', commentId), {
        content: trimmed,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `posts/${postId}/comments/${commentId}`
      );
    }
  },

  async deleteComment(
    postId: string,
    comment: Comment,
    allComments: Comment[]
  ): Promise<void> {
    const batch = writeBatch(db);
    const postRef = doc(db, 'posts', postId);
    const commentRef = doc(db, 'posts', postId, 'comments', comment.id);

    const hasReplies = allComments.some((c) => c.parentId === comment.id);

    if (comment.parentId === null && hasReplies) {
      batch.update(commentRef, {
        content: '삭제된 댓글입니다.',
        isDeleted: true,
        updatedAt: serverTimestamp(),
      });
      batch.update(postRef, {
        commentsCount: increment(-1),
        lastCommentId: comment.id,
      });
    } else {
      batch.delete(commentRef);
      batch.update(postRef, {
        commentsCount: increment(-1),
        lastCommentId: comment.id,
      });

      if (comment.parentId !== null) {
        const parent = allComments.find((c) => c.id === comment.parentId);
        const remainingReplies = allComments.filter(
          (c) => c.parentId === comment.parentId && c.id !== comment.id
        );
        if (parent?.isDeleted && remainingReplies.length === 0) {
          batch.delete(doc(db, 'posts', postId, 'comments', parent.id));
        }
      }
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `posts/${postId}/comments/${comment.id}`
      );
    }
  },

  async toggleCommentLike(
    postId: string,
    commentId: string,
    currentlyLiked: boolean,
    visitorId: string
  ): Promise<void> {
    const batch = writeBatch(db);
    const commentRef = doc(db, 'posts', postId, 'comments', commentId);
    const likeRef = doc(
      db,
      'posts',
      postId,
      'comments',
      commentId,
      'likes',
      visitorId
    );

    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(commentRef, { likesCount: increment(-1) });
    } else {
      batch.set(likeRef, {
        userId: visitorId,
        createdAt: serverTimestamp(),
      });
      batch.update(commentRef, { likesCount: increment(1) });
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `posts/${postId}/comments/${commentId}/likes/${visitorId}`
      );
    }
  },

  // ---- Explicit One-Time Sample Seeding ----
  async seedSamplePosts(visitorId: string): Promise<void> {
    const metaRef = doc(db, 'meta', 'boardStats');
    let metaSnap;
    try {
      metaSnap = await getDoc(metaRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'meta/boardStats');
    }

    if (metaSnap.exists() && metaSnap.data().seeded === true) {
      return;
    }

    const baseNum = metaSnap.exists()
      ? Number(metaSnap.data().lastPostNumber ?? 0)
      : 0;

    const batch1 = writeBatch(db);
    if (!metaSnap.exists()) {
      batch1.set(metaRef, {
        lastPostNumber: baseNum + 3,
        seeded: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch1.update(metaRef, {
        lastPostNumber: baseNum + 3,
        seeded: true,
        updatedAt: serverTimestamp(),
      });
    }

    const post1Ref = doc(collection(db, 'posts'));
    batch1.set(post1Ref, {
      number: baseNum + 1,
      title: '기록의 밀도를 높이는 짧은 글쓰기 습관 3가지',
      content:
        '거창한 에세이가 아니더라도 매일 5줄씩 생각을 정리하는 습관을 들인지 반년이 지났습니다.\n\n1. 제목을 먼저 정하지 않고 핵심 문장 한 줄부터 적기\n2. 그날 찍은 사진 한 장을 고른 뒤 당시의 감정을 덧붙이기\n3. 일주일에 한 번은 내가 쓴 글을 소리 내어 읽어보며 군더더기 덜어내기\n\n꾸준히 남긴 짧은 메모들이 나중에 꽤 단단한 아카이브가 되어주더군요.',
      authorId: visitorId,
      authorNickname: '모노에디터',
      visibility: 'public',
      thumbnail: '',
      imageCount: 0,
      views: 0,
      likesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp(),
    });

    const post2Ref = doc(collection(db, 'posts'));
    const img2 = concreteGalleryImg;
    batch1.set(post2Ref, {
      number: baseNum + 2,
      title: '주말 오후, 성수동 콘크리트 갤러리에 들어온 빛의 결',
      content:
        '오후 세 시 무렵 전시관 복도로 길게 들어오는 그림자가 인상적이어서 카메라에 담아보았습니다.\n\n장식적인 요소를 덜어낸 공간일수록 계절과 시간대에 따라 달라지는 자연광 자체가 하나의 작품처럼 느껴집니다.',
      authorId: visitorId,
      authorNickname: '김서울',
      visibility: 'public',
      thumbnail: img2,
      imageCount: 1,
      views: 0,
      likesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp(),
    });
    batch1.set(doc(collection(db, 'posts', post2Ref.id, 'images')), {
      postId: post2Ref.id,
      authorId: visitorId,
      index: 0,
      dataUrl: img2,
      visibility: 'public',
      createdAt: serverTimestamp(),
    });

    const post3Ref = doc(collection(db, 'posts'));
    const img3a = minimalDeskImg;
    const img3b = ceramicPourOverImg;
    batch1.set(post3Ref, {
      number: baseNum + 3,
      title: '미니멀 데스크 셋업과 아침 핸드드립 루틴 기록',
      content:
        '작업실 책상을 비우고 꼭 필요한 모니터와 키보드, 노트 한 권만 남기니 집중력이 확실히 달라졌습니다.\n\n오전 아홉 시에 맞춰 원두 18g을 갈아 천천히 내려 마시는 시간은 하루를 차분하게 여는 가장 좋은 의식입니다. 추천하고 싶은 데스크 아이템이 있다면 댓글로 공유해 주세요.',
      authorId: visitorId,
      authorNickname: '모노에디터',
      visibility: 'public',
      thumbnail: img3a,
      imageCount: 2,
      views: 0,
      likesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp(),
    });
    batch1.set(doc(collection(db, 'posts', post3Ref.id, 'images')), {
      postId: post3Ref.id,
      authorId: visitorId,
      index: 0,
      dataUrl: img3a,
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
    batch1.set(doc(collection(db, 'posts', post3Ref.id, 'images')), {
      postId: post3Ref.id,
      authorId: visitorId,
      index: 1,
      dataUrl: img3b,
      visibility: 'public',
      createdAt: serverTimestamp(),
    });

    try {
      await batch1.commit();

      const cmtRef = doc(collection(db, 'posts', post3Ref.id, 'comments'));
      const batch2 = writeBatch(db);
      batch2.set(cmtRef, {
        postId: post3Ref.id,
        parentId: null,
        authorId: visitorId,
        authorNickname: '김서울',
        content: '콘크리트 벽면과 우드 데스크 조합이 정말 차분하고 멋지네요!',
        likesCount: 0,
        isDeleted: false,
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
      batch2.update(post3Ref, {
        commentsCount: increment(1),
        lastCommentId: cmtRef.id,
      });
      await batch2.commit();

      const replyRef = doc(collection(db, 'posts', post3Ref.id, 'comments'));
      const batch3 = writeBatch(db);
      batch3.set(replyRef, {
        postId: post3Ref.id,
        parentId: cmtRef.id,
        authorId: visitorId,
        authorNickname: '모노에디터',
        content: '감사합니다! 두 번째 핸드드립 사진도 함께 첨부해 두었습니다.',
        likesCount: 0,
        isDeleted: false,
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
      batch3.update(post3Ref, {
        commentsCount: increment(1),
        lastCommentId: replyRef.id,
      });
      await batch3.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'posts');
    }
  },
};
