import React, { useEffect, useRef, useState } from 'react';

interface WheelColumnProps {
  max: number;
  value: number;
  onChange: (val: number) => void;
  label: string;
  disabled?: boolean;
}

const ITEM_HEIGHT = 36;

const WheelColumn: React.FC<WheelColumnProps> = ({
  max,
  value,
  onChange,
  label,
  disabled = false,
}) => {
  const listRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<number | null>(null);
  const isUserScrollingRef = useRef(false);

  const items = Array.from({ length: max + 1 }, (_, i) => i);

  useEffect(() => {
    const el = listRef.current;
    if (!el || isUserScrollingRef.current) return;
    el.scrollTo({ top: value * ITEM_HEIGHT, behavior: 'smooth' });
  }, [value]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el || disabled) return;
    isUserScrollingRef.current = true;

    if (scrollTimeoutRef.current !== null) {
      window.clearTimeout(scrollTimeoutRef.current);
    }

    const rawIndex = Math.round(el.scrollTop / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(max, rawIndex));
    if (clamped !== value) {
      onChange(clamped);
    }

    scrollTimeoutRef.current = window.setTimeout(() => {
      isUserScrollingRef.current = false;
      if (el) {
        el.scrollTo({ top: clamped * ITEM_HEIGHT, behavior: 'smooth' });
      }
    }, 110);
  };

  const handleSelectItem = (idx: number) => {
    if (disabled) return;
    onChange(idx);
    listRef.current?.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col items-center">
      <span className="text-[10px] font-medium text-amber-200/75 mb-1">{label}</span>
      <div
        className={`relative w-16 sm:w-20 h-[108px] rounded-xl bg-black/35 border border-amber-100/12 overflow-hidden ${
          disabled ? 'opacity-50 pointer-events-none' : ''
        }`}
      >
        {/* Center selection highlight band */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-1/2 -translate-y-1/2 h-[36px] rounded-lg bg-amber-300/16 border border-amber-200/25"
        />

        {/* Top/bottom fade mask */}
        <div
          ref={listRef}
          onScroll={handleScroll}
          style={{
            scrollSnapType: 'y mandatory',
            touchAction: 'pan-y',
            overscrollBehavior: 'contain',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, black 28%, black 72%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 28%, black 72%, transparent 100%)',
          }}
          className="h-full overflow-y-auto py-[36px] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((num) => {
            const selected = num === value;
            return (
              <button
                key={num}
                type="button"
                onClick={() => handleSelectItem(num)}
                style={{ scrollSnapAlign: 'center', height: `${ITEM_HEIGHT}px` }}
                className={`w-full flex items-center justify-center tabular-nums text-base transition-all ${
                  selected
                    ? 'font-semibold text-[#fff7e8] scale-110'
                    : 'font-normal text-amber-100/45 hover:text-amber-100/80'
                }`}
              >
                {String(num).padStart(2, '0')}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface SleepTimerWheelProps {
  remainingSeconds: number | null;
  labels: {
    hours: string;
    minutes: string;
    seconds: string;
    start: string;
    stop: string;
  };
  onStartTimer: (totalSeconds: number) => void;
  onStopTimer: () => void;
}

export const SleepTimerWheel: React.FC<SleepTimerWheelProps> = ({
  remainingSeconds,
  labels,
  onStartTimer,
  onStopTimer,
}) => {
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(15);
  const [seconds, setSeconds] = useState(0);

  const isRunning = remainingSeconds !== null && remainingSeconds > 0;
  const totalSelected = hours * 3600 + minutes * 60 + seconds;

  const formatCountdown = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-3">
      {!isRunning ? (
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          <WheelColumn max={23} value={hours} onChange={setHours} label={labels.hours} />
          <span className="text-lg font-semibold text-amber-200/60 pt-4">:</span>
          <WheelColumn max={59} value={minutes} onChange={setMinutes} label={labels.minutes} />
          <span className="text-lg font-semibold text-amber-200/60 pt-4">:</span>
          <WheelColumn max={59} value={seconds} onChange={setSeconds} label={labels.seconds} />
        </div>
      ) : (
        <div className="py-3 rounded-2xl bg-black/30 border border-amber-200/20 text-center">
          <div className="text-2xl sm:text-3xl font-semibold tabular-nums tracking-wider text-[#fff7e8]">
            {formatCountdown(remainingSeconds)}
          </div>
        </div>
      )}

      {!isRunning ? (
        <button
          type="button"
          disabled={totalSelected <= 0}
          onClick={() => onStartTimer(totalSelected)}
          className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-[#1a0f0a] bg-gradient-to-r from-amber-200 via-amber-100 to-amber-300 hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
        >
          {labels.start}
        </button>
      ) : (
        <button
          type="button"
          onClick={onStopTimer}
          className="w-full py-2.5 px-4 rounded-xl text-xs font-medium text-amber-100 bg-white/10 hover:bg-white/16 border border-amber-200/20 transition-colors"
        >
          {labels.stop}
        </button>
      )}
    </div>
  );
};
