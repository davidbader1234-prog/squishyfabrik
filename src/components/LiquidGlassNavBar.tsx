import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getTranslations } from '../i18n';
import { AppLanguage, NavTab } from '../types';
import {
  ChristmasAccountIcon,
  ChristmasHomeIcon,
  ChristmasSearchIcon,
  ChristmasSettingsIcon,
} from './ChristmasIcons';

interface LiquidGlassNavBarProps {
  activeTab: NavTab;
  language: AppLanguage;
  onSelectTab: (tab: NavTab) => void;
  onSlideStep?: () => void;
}

interface SlotMetric {
  id: NavTab;
  left: number;
  width: number;
  center: number;
}

const TAB_ORDER: NavTab[] = ['home', 'search', 'settings', 'account'];

export const LiquidGlassNavBar: React.FC<LiquidGlassNavBarProps> = ({
  activeTab,
  language,
  onSelectTab,
  onSlideStep,
}) => {
  const t = getTranslations(language).nav;
  const trackRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Record<NavTab, HTMLButtonElement | null>>({
    home: null,
    search: null,
    settings: null,
    account: null,
  });

  const [metrics, setMetrics] = useState<SlotMetric[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [dragLeft, setDragLeft] = useState<number | null>(null);
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const [stretch, setStretch] = useState(0);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startClientX: number;
    startBoxLeft: number;
    currentBoxLeft: number;
    boxWidth: number;
    moved: boolean;
    lastX: number;
    lastTime: number;
    lastSelectedTab: NavTab;
  }>({
    active: false,
    pointerId: null,
    startClientX: 0,
    startBoxLeft: 0,
    currentBoxLeft: 0,
    boxWidth: 84,
    moved: false,
    lastX: 0,
    lastTime: 0,
    lastSelectedTab: activeTab,
  });

  const measureSlots = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const measured: SlotMetric[] = [];
    for (const id of TAB_ORDER) {
      const btn = buttonRefs.current[id];
      if (!btn) continue;
      const left = btn.offsetLeft;
      const width = btn.offsetWidth;
      measured.push({ id, left, width, center: left + width * 0.5 });
    }
    if (measured.length === 4) {
      setMetrics(measured);
    }
  }, []);

  useLayoutEffect(() => {
    measureSlots();
    const track = trackRef.current;
    if (!track) return;
    const ro = new ResizeObserver(measureSlots);
    ro.observe(track);
    Object.values(buttonRefs.current).forEach((btn) => {
      if (btn) ro.observe(btn);
    });
    if (document.fonts?.ready) {
      void document.fonts.ready.then(measureSlots);
    }
    window.addEventListener('resize', measureSlots);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureSlots);
    };
  }, [measureSlots, language]);

  const activeMetric = metrics.find((m) => m.id === activeTab) ?? metrics[0];

  const findNearestTab = useCallback(
    (centerX: number): SlotMetric | undefined => {
      if (metrics.length === 0) return undefined;
      let best = metrics[0];
      let bestDist = Math.abs(centerX - best.center);
      for (let i = 1; i < metrics.length; i++) {
        const d = Math.abs(centerX - metrics[i].center);
        if (d < bestDist) {
          bestDist = d;
          best = metrics[i];
        }
      }
      return best;
    },
    [metrics]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const track = trackRef.current;
    if (!track || metrics.length === 0 || !activeMetric) return;

    const trackRect = track.getBoundingClientRect();
    const pointerLocalX = e.clientX - trackRect.left;

    const inActiveBox =
      pointerLocalX >= activeMetric.left &&
      pointerLocalX <= activeMetric.left + activeMetric.width;

    const initialLeft = inActiveBox
      ? activeMetric.left
      : Math.max(
          metrics[0].left,
          Math.min(
            metrics[metrics.length - 1].left,
            pointerLocalX - activeMetric.width * 0.5
          )
        );

    track.setPointerCapture(e.pointerId);

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startBoxLeft: initialLeft,
      currentBoxLeft: initialLeft,
      boxWidth: activeMetric.width,
      moved: false,
      lastX: e.clientX,
      lastTime: performance.now(),
      lastSelectedTab: activeTab,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    const track = trackRef.current;
    if (!ds.active || !track || metrics.length === 0) return;

    const deltaFromStart = e.clientX - ds.startClientX;
    if (!ds.moved && Math.abs(deltaFromStart) > 5) {
      ds.moved = true;
      setIsDragging(true);
    }

    if (!ds.moved) return;

    const minLeft = metrics[0].left;
    const lastMetric = metrics[metrics.length - 1];
    const maxRight = lastMetric.left + lastMetric.width;
    const boxW = ds.boxWidth;

    const rawCenter = ds.startBoxLeft + deltaFromStart + boxW * 0.5;
    const clampedLeft = Math.max(minLeft, Math.min(maxRight - boxW, rawCenter - boxW * 0.5));

    const now = performance.now();
    const dt = Math.max(8, now - ds.lastTime);
    const vx = Math.abs(e.clientX - ds.lastX) / dt;
    const nextStretch = Math.min(0.14, vx * 0.08);
    ds.lastX = e.clientX;
    ds.lastTime = now;
    ds.currentBoxLeft = clampedLeft;

    setDragLeft(clampedLeft);
    setDragWidth(boxW);
    setStretch(nextStretch);

    const nearest = findNearestTab(clampedLeft + boxW * 0.5);
    if (nearest && nearest.id !== ds.lastSelectedTab) {
      ds.lastSelectedTab = nearest.id;
      onSelectTab(nearest.id);
      onSlideStep?.();
    }
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    const track = trackRef.current;
    if (!ds.active) return;

    if (track && ds.pointerId !== null && track.hasPointerCapture(ds.pointerId)) {
      try {
        track.releasePointerCapture(ds.pointerId);
      } catch {
        // Ignore
      }
    }

    if (ds.moved) {
      const nearest = findNearestTab(ds.currentBoxLeft + ds.boxWidth * 0.5);
      if (nearest && nearest.id !== activeTab) {
        onSelectTab(nearest.id);
      }
    } else if (track) {
      const trackRect = track.getBoundingClientRect();
      const localX = e.clientX - trackRect.left;
      const target = findNearestTab(localX);
      if (target) {
        if (target.id !== activeTab) {
          onSlideStep?.();
        }
        onSelectTab(target.id);
      }
    }

    ds.active = false;
    ds.pointerId = null;
    ds.moved = false;
    setIsDragging(false);
    setDragLeft(null);
    setDragWidth(null);
    setStretch(0);
  };

  useEffect(() => {
    if (!isDragging) return;
    const id = window.setInterval(() => {
      setStretch((prev) => (prev > 0.005 ? prev * 0.72 : 0));
    }, 30);
    return () => clearInterval(id);
  }, [isDragging]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const idx = TAB_ORDER.indexOf(activeTab);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = TAB_ORDER[(idx + 1) % TAB_ORDER.length];
      onSelectTab(next);
      onSlideStep?.();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length];
      onSelectTab(prev);
      onSlideStep?.();
    }
  };

  const boxLeft = isDragging && dragLeft !== null ? dragLeft : (activeMetric?.left ?? 8);
  const boxWidth = isDragging && dragWidth !== null ? dragWidth : (activeMetric?.width ?? 84);

  const labels: Record<NavTab, string> = {
    home: t.home,
    search: t.search,
    settings: t.settings,
    account: t.account,
  };

  const renderButton = (tab: NavTab) => {
    const isActive = activeTab === tab;
    const label = labels[tab];

    const iconClass = `w-[24px] h-[24px] sm:w-[26px] sm:h-[26px] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
      isActive ? 'scale-110' : 'scale-100'
    }`;

    return (
      <button
        key={tab}
        ref={(el) => {
          buttonRefs.current[tab] = el;
        }}
        type="button"
        role="tab"
        aria-selected={isActive}
        aria-label={label}
        onClick={(e) => {
          if (e.detail === 0) {
            onSelectTab(tab);
            onSlideStep?.();
          }
        }}
        className={`relative z-10 flex flex-col items-center justify-center gap-0.5 h-[58px] sm:h-[62px] w-full rounded-[22px] select-none cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 transition-colors duration-150 ${
          isActive
            ? 'text-[#fff7e8]'
            : 'text-[#f3dec3]/76 hover:text-[#faebd6]'
        }`}
      >
        {tab === 'home' && <ChristmasHomeIcon active={isActive} className={iconClass} />}
        {tab === 'search' && <ChristmasSearchIcon active={isActive} className={iconClass} />}
        {tab === 'settings' && <ChristmasSettingsIcon active={isActive} className={iconClass} />}
        {tab === 'account' && <ChristmasAccountIcon active={isActive} className={iconClass} />}
        <span
          className={`text-[10px] sm:text-[11px] font-medium leading-none tracking-tight whitespace-nowrap shrink-0 transition-opacity duration-150 ${
            isActive ? 'opacity-100 text-amber-100' : 'opacity-84'
          }`}
        >
          {label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Liquid Glass Navigation"
      onKeyDown={handleKeyDown}
      className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,440px)] pb-[env(safe-area-inset-bottom)]"
    >
      <div
        aria-hidden="true"
        className="absolute -inset-x-6 -bottom-2 h-10 rounded-full blur-2xl pointer-events-none opacity-65"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255, 160, 68, 0.36) 0%, rgba(185, 68, 28, 0.14) 55%, transparent 80%)',
        }}
      />

      <div
        ref={trackRef}
        role="tablist"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{ touchAction: 'none' }}
        className="liquid-glass-dock relative grid grid-cols-4 gap-1 p-1.5 sm:p-2 rounded-[28px] sm:rounded-[30px] select-none cursor-grab active:cursor-grabbing"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-[1px] h-[1px] rounded-full bg-gradient-to-r from-transparent via-amber-100/60 to-transparent"
        />

        <div
          aria-hidden="true"
          style={{
            width: `${boxWidth}px`,
            transform: `translate3d(${boxLeft}px, 0, 0) scale(${1 + stretch}, ${1 - stretch * 0.45})`,
            transition: isDragging
              ? 'none'
              : 'transform 250ms cubic-bezier(0.16, 1, 0.3, 1), width 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="liquid-glass-kasten pointer-events-none absolute top-1.5 bottom-1.5 sm:top-2 sm:bottom-2 left-0 rounded-[22px] will-change-transform"
        >
          <div
            className="absolute inset-x-2.5 top-[2px] h-[42%] rounded-full opacity-55"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0) 100%)',
            }}
          />
          <div
            className="absolute inset-x-4 bottom-[2px] h-[2px] rounded-full opacity-80"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255, 206, 130, 0.9) 50%, transparent 100%)',
            }}
          />
        </div>

        {TAB_ORDER.map(renderButton)}
      </div>
    </nav>
  );
};
