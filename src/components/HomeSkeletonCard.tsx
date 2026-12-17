import React from 'react';

export const HomeSkeletonCard: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="liquid-glass-panel pointer-events-auto w-[min(64vw,264px)] sm:w-[min(42vw,310px)] overflow-hidden touch-none rounded-[24px] p-3 sm:p-3.5 flex flex-col gap-1.5 sm:gap-2"
    >
      {/* Top-left profile circle + uploader name bar */}
      <div className="flex items-center gap-2.5">
        <div className="skeleton-shimmer w-8 h-8 sm:w-9 sm:h-9 rounded-full shrink-0 border border-amber-100/15" />
        <div className="skeleton-shimmer h-3 w-28 sm:w-32 rounded-full border border-amber-100/10" />
      </div>

      {/* Large image skeleton */}
      <div className="skeleton-shimmer w-full aspect-[16/8] sm:aspect-[16/9] rounded-xl border border-amber-100/12 shrink-0" />

      {/* Title bar skeleton */}
      <div className="skeleton-shimmer h-3 w-3/5 rounded-full border border-amber-100/10" />

      {/* Description line skeletons */}
      <div className="flex flex-col gap-1">
        <div className="skeleton-shimmer h-2 w-full rounded-full" />
        <div className="skeleton-shimmer h-2 w-[88%] rounded-full" />
        <div className="skeleton-shimmer h-2 w-[66%] rounded-full" />
      </div>

      {/* 2 elongated stacked button skeletons */}
      <div className="flex flex-col gap-1.5 pt-0.5">
        <div className="skeleton-shimmer w-full h-8 sm:h-9 rounded-xl border border-amber-100/12" />
        <div className="skeleton-shimmer w-full h-8 sm:h-9 rounded-xl border border-amber-100/12" />
      </div>

      {/* Heart skeleton button for saving to gallery */}
      <div className="skeleton-shimmer w-full h-8 sm:h-9 rounded-xl border border-amber-100/15 flex items-center justify-center">
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 text-amber-100/35 fill-current"
          aria-hidden="true"
        >
          <path d="M12 20.6l-1.45-1.32C5.4 14.66 2 11.58 2 7.8 2 4.72 4.42 2.3 7.5 2.3c1.74 0 3.41.81 4.5 2.09C13.09 3.11 14.76 2.3 16.5 2.3 19.58 2.3 22 4.72 22 7.8c0 3.78-3.4 6.86-8.55 11.49L12 20.6z" />
        </svg>
      </div>
    </div>
  );
};
