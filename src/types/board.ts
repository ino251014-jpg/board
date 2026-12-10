export interface VisitorIdentity {
  id: string;
  nickname: string;
}

export interface Comment {
  id: string;
  postId: string;
  parentId: string | null;
  authorId: string;
  authorNickname: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
  likesCount: number;
  isLiked?: boolean;
  isDeleted: boolean;
}

export interface PostImageItem {
  id: string;
  index: number;
  dataUrl: string;
}

export interface Post {
  id: string;
  number: number;
  title: string;
  content: string;
  authorId: string;
  authorNickname: string;
  createdAt: string;
  updatedAt?: string;
  views: number;
  likesCount: number;
  commentsCount: number;
  thumbnail: string;
  imageCount: number;
  isLiked?: boolean;
  images?: string[];
  comments?: Comment[];
}

export type SortOption = 'latest' | 'views' | 'likes';

export type BoardFilterTab = 'all' | 'photos' | 'popular';

export interface PostInput {
  title: string;
  content: string;
  authorNickname: string;
  images: string[];
}
