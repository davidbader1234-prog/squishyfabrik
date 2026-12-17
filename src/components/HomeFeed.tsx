import React, { useState } from 'react';
import { Crown, Eye, EyeOff, FolderOpen, Heart, UserCheck, UserPlus } from 'lucide-react';
import { getTranslations } from '../i18n';
import { AppLanguage, CreatorPost } from '../types';
import { HomeSkeletonCard } from './HomeSkeletonCard';

interface HomeFeedProps {
  posts: CreatorPost[];
  loading: boolean;
  language: AppLanguage;
  followingIds: string[];
  savedPostIds: string[];
  onOpenPost: (post: CreatorPost) => void;
  onToggleFollow: (authorId: string) => void;
  onToggleSave: (postId: string) => void;
}

export const HomeFeed: React.FC<HomeFeedProps> = ({
  posts,
  loading,
  language,
  followingIds,
  savedPostIds,
  onOpenPost,
  onToggleFollow,
  onToggleSave,
}) => {
  const t = getTranslations(language);
  // Keep the fireplace 100% unobstructed by default on mobile/tablet/preview panes (< 1024px)
  const [cardsVisible, setCardsVisible] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false
  );

  return (
    <div className="fixed left-3 sm:left-5 top-16 sm:top-20 bottom-24 sm:bottom-28 z-20 flex flex-col items-start gap-2 pointer-events-none">
      <button
        type="button"
        onClick={() => setCardsVisible((prev) => !prev)}
        className="liquid-glass-dock pointer-events-auto h-9 px-3.5 rounded-xl text-xs font-semibold text-amber-100 hover:text-[#fff7eb] flex items-center gap-1.5 transition-transform active:scale-95 shrink-0"
      >
        {cardsVisible ? (
          <>
            <EyeOff className="w-3.5 h-3.5 text-amber-300" />
            <span>{t.site.showFireplace}</span>
          </>
        ) : (
          <>
            <Eye className="w-3.5 h-3.5 text-amber-300" />
            <span>
              {t.site.showCards}
              {posts.length > 0 ? ` (${posts.length})` : ''}
            </span>
          </>
        )}
      </button>

      {cardsVisible &&
        (loading || posts.length === 0 ? (
          <HomeSkeletonCard />
        ) : (
          <div className="overflow-y-auto cozy-scroll pr-1 pb-2 flex flex-col items-start gap-4 pointer-events-none max-h-full">
            {posts.map((post) => {
              const isFollowing = followingIds.includes(post.authorId);
              const isSaved = savedPostIds.includes(post.id);

              return (
                <article
                  key={post.id}
                  className="liquid-glass-panel pointer-events-auto w-[min(78vw,278px)] lg:w-[280px] overflow-hidden shrink-0 rounded-[24px] p-3.5 flex flex-col gap-2.5 transition-transform duration-200"
                >
                  {/* Top-left Creator profile circle + name */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {post.authorAvatarUrl ? (
                        <img
                          src={post.authorAvatarUrl}
                          alt={post.authorName}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="w-9 h-9 rounded-full object-cover border border-amber-200/40 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-amber-300/20 border border-amber-200/30 flex items-center justify-center text-xs font-semibold text-amber-100 shrink-0">
                          {post.authorName.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-semibold text-[#fff7eb] truncate">
                          {post.authorName}
                        </span>
                        {post.authorIsAdmin && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-200 bg-amber-400/20 px-1.5 py-0.5 rounded-md border border-amber-300/40 shrink-0">
                            <Crown className="w-2.5 h-2.5" />
                            {t.account.adminBadge}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] text-amber-100/65 tabular-nums shrink-0">
                      {post.fileCount} {t.search.filesCount}
                    </span>
                  </div>

                  {/* Large uploaded preview image */}
                  <button
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="group relative w-full aspect-[16/9] rounded-xl overflow-hidden border border-amber-100/15 bg-black/40 text-left"
                  >
                    {post.images[0] && (
                      <img
                        src={post.images[0]}
                        alt={post.title}
                        draggable={false}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    )}
                    {post.images.length > 1 && (
                      <span className="absolute right-2 bottom-2 px-2 py-0.5 rounded-lg bg-black/65 text-[11px] font-medium text-amber-100 tabular-nums">
                        +{post.images.length - 1}
                      </span>
                    )}
                  </button>

                  {/* Title & optional Description */}
                  <button
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="text-left space-y-1 focus:outline-none"
                  >
                    <h3 className="text-sm sm:text-base font-semibold text-[#fff7eb] truncate">
                      {post.title}
                    </h3>
                    {post.description && (
                      <p className="text-xs leading-relaxed text-amber-100/75 line-clamp-2">
                        {post.description}
                      </p>
                    )}
                  </button>

                  {/* 2 elongated stacked buttons */}
                  <div className="flex flex-col gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onOpenPost(post)}
                      className="w-full h-9 rounded-xl text-xs font-semibold text-[#1a0f0a] bg-gradient-to-r from-amber-200 via-amber-100 to-amber-300 hover:brightness-105 transition-all flex items-center justify-center gap-1.5"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>{t.actions.viewPost}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFollow(post.authorId)}
                      className={`w-full h-9 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 border ${
                        isFollowing
                          ? 'bg-amber-300/24 text-amber-50 border-amber-300/45'
                          : 'bg-white/10 hover:bg-white/16 text-amber-100 border-amber-100/15'
                      }`}
                    >
                      {isFollowing ? (
                        <UserCheck className="w-3.5 h-3.5" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5" />
                      )}
                      <span>{isFollowing ? t.actions.followingCreator : t.actions.followCreator}</span>
                    </button>
                  </div>

                  {/* Heart button saving to Magische Galerie */}
                  <button
                    type="button"
                    onClick={() => onToggleSave(post.id)}
                    aria-label={t.actions.saveGallery}
                    className={`w-full h-9 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
                      isSaved
                        ? 'bg-rose-500/25 border-rose-300/50 text-rose-100'
                        : 'bg-white/8 hover:bg-white/14 border-amber-100/15 text-amber-100/85'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                    <span>{isSaved ? t.actions.savedGallery : t.actions.saveGallery}</span>
                  </button>
                </article>
              );
            })}
          </div>
        ))}
    </div>
  );
};
