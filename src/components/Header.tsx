import React from 'react';
import { LogIn, LogOut, User as UserIcon } from 'lucide-react';
import { BoardFilterTab, User } from '../types/board';

interface HeaderProps {
  currentUser: User | null;
  activeTab: BoardFilterTab;
  onSelectTab: (tab: BoardFilterTab) => void;
  onGoHome: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  activeTab,
  onSelectTab,
  onGoHome,
  onOpenLogin,
  onLogout,
}) => {
  const navItems: { id: BoardFilterTab; label: string }[] = [
    { id: 'all', label: '전체 글' },
    { id: 'photos', label: '사진 게시글' },
    { id: 'popular', label: '인기 글' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={onGoHome}
          className="text-lg font-bold tracking-tight text-neutral-900 whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 rounded"
        >
          모노보드
        </button>

        <nav className="hidden md:flex items-center gap-6" aria-label="게시판 분류">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 ${
                  isActive
                    ? 'border-neutral-900 text-neutral-900'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900 hover:border-neutral-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {currentUser ? (
            <>
              <div className="flex items-center gap-1.5 text-sm text-neutral-700 whitespace-nowrap shrink-0">
                <UserIcon className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
                <span className="font-medium max-w-[110px] sm:max-w-[160px] truncate">
                  {currentUser.nickname}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>로그아웃</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>로그인</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
