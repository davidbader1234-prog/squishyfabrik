import React, { useEffect, useState } from 'react';
import { Maximize2, Plus, Users } from 'lucide-react';
import { getTranslations } from '../i18n';
import { AppLanguage } from '../types';

interface LiveStatsBarProps {
  language: AppLanguage;
  showUploadButton: boolean;
  onUploadClick: () => void;
}

interface PresenceSnapshot {
  onlineCount: number;
  totalVisits: number;
  serverTime: number;
}

let memoryTabSessionId: string | null = null;
let memoryVisitCounted = false;

function getStableTabSessionId(): string {
  if (memoryTabSessionId) return memoryTabSessionId;
  const storageKey = 'kaminabend_presence_sid_v2';
  try {
    const existing = sessionStorage.getItem(storageKey);
    if (existing) {
      memoryTabSessionId = existing;
      return existing;
    }
    const created = `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(storageKey, created);
    memoryTabSessionId = created;
    return created;
  } catch {
    const created = `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    memoryTabSessionId = created;
    return created;
  }
}

function consumeNewVisitFlag(): boolean {
  if (memoryVisitCounted) return false;
  const flagKey = 'kaminabend_visit_counted_v2';
  try {
    if (sessionStorage.getItem(flagKey)) {
      memoryVisitCounted = true;
      return false;
    }
    sessionStorage.setItem(flagKey, '1');
    memoryVisitCounted = true;
    return true;
  } catch {
    memoryVisitCounted = true;
    return true;
  }
}

export const LiveStatsBar: React.FC<LiveStatsBarProps> = ({
  language,
  showUploadButton,
  onUploadClick,
}) => {
  const t = getTranslations(language);
  const [stats, setStats] = useState<PresenceSnapshot>({
    onlineCount: 0,
    totalVisits: 0,
    serverTime: Date.now(),
  });
  const [clockText, setClockText] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [currentUrl, setCurrentUrl] = useState<string>('/');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentUrl(window.location.href);
    }

    const sid = getStableTabSessionId();
    const shouldCountVisit = consumeNewVisitFlag();
    let active = true;

    const applySnapshot = (data: PresenceSnapshot) => {
      if (!active) return;
      setStats({
        onlineCount: typeof data.onlineCount === 'number' ? Math.max(0, data.onlineCount) : 0,
        totalVisits: typeof data.totalVisits === 'number' ? Math.max(0, data.totalVisits) : 0,
        serverTime: data.serverTime || Date.now(),
      });
      if (data.serverTime) {
        setClockText(
          new Date(data.serverTime).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      }
    };

    const sendHeartbeat = async (isInitial: boolean) => {
      try {
        const res = await fetch('/api/presence/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({
            sessionId: sid,
            isNewVisit: isInitial && shouldCountVisit,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as PresenceSnapshot;
          applySnapshot(data);
        }
      } catch {
        // Ignore transient network errors
      }
    };

    void sendHeartbeat(true);
    const heartbeatTimer = window.setInterval(() => {
      void sendHeartbeat(false);
    }, 3000);

    const handleLeave = () => {
      try {
        const payload = JSON.stringify({ sessionId: sid });
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: 'application/json' });
          navigator.sendBeacon('/api/presence/leave', blob);
        } else {
          void fetch('/api/presence/leave', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
            keepalive: true,
          });
        }
      } catch {
        // Ignore leave beacon errors
      }
    };

    window.addEventListener('pagehide', handleLeave);
    window.addEventListener('beforeunload', handleLeave);

    let eventSource: EventSource | null = null;
    let fallbackPoll: number | null = null;

    const startFallbackPolling = () => {
      if (fallbackPoll !== null) return;
      fallbackPoll = window.setInterval(async () => {
        try {
          const res = await fetch('/api/presence/stats', { cache: 'no-store' });
          if (res.ok) {
            const data = (await res.json()) as PresenceSnapshot;
            applySnapshot(data);
          }
        } catch {
          // Ignore polling hiccups
        }
      }, 1000);
    };

    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource('/api/presence/stream');
      eventSource.onmessage = (evt) => {
        try {
          const data = JSON.parse(evt.data) as PresenceSnapshot;
          applySnapshot(data);
        } catch {
          // Ignore malformed chunk
        }
      };
      eventSource.onerror = () => {
        eventSource?.close();
        eventSource = null;
        startFallbackPolling();
      };
    } else {
      startFallbackPolling();
    }

    const localClockTimer = window.setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);

    return () => {
      active = false;
      window.clearInterval(heartbeatTimer);
      window.clearInterval(localClockTimer);
      if (fallbackPoll !== null) window.clearInterval(fallbackPoll);
      window.removeEventListener('pagehide', handleLeave);
      window.removeEventListener('beforeunload', handleLeave);
      eventSource?.close();
    };
  }, []);

  return (
    <header className="fixed top-3 sm:top-4 inset-x-0 z-30 flex justify-center px-2.5 sm:px-5 pointer-events-none">
      <div className="liquid-glass-dock pointer-events-auto w-full max-w-[940px] rounded-2xl px-3 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2">
        {/* Website Name */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display text-base sm:text-xl font-semibold tracking-wide text-[#fff7eb] whitespace-nowrap truncate">
            {t.site.brandName}
          </span>
        </div>

        {/* Live 1-second Visitor Counter */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 text-[11px] sm:text-xs text-amber-100/90 tabular-nums shrink-0">
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{t.site.liveLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[#fff7eb]">
            <Users className="w-3.5 h-3.5 text-amber-300" />
            <span className="font-semibold">{stats.onlineCount}</span>
            <span className="text-amber-100/75">{t.site.onlineNow}</span>
          </span>
          <span className="text-amber-100/40" aria-hidden="true">
            ·
          </span>
          <span className="text-amber-100/85">
            <span className="font-semibold text-[#fff7eb]">{stats.totalVisits}</span>{' '}
            <span className="text-amber-100/75">{t.site.totalVisitors}</span>
          </span>
          <span className="hidden lg:inline text-amber-200/65 text-[11px]">{clockText}</span>
        </div>

        {/* Action Cluster: Full View (New Window), Upload */}
        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={currentUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={t.site.fullView}
            className="h-8 px-2.5 rounded-xl text-[11px] sm:text-xs font-medium text-amber-100 bg-white/10 hover:bg-white/20 border border-amber-100/20 active:scale-95 transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Maximize2 className="w-3.5 h-3.5 text-amber-200" />
            <span className="hidden md:inline">{t.site.fullView}</span>
          </a>

          {showUploadButton && (
            <button
              type="button"
              onClick={onUploadClick}
              className="h-8 px-2.5 sm:px-3.5 rounded-xl text-[11px] sm:text-xs font-semibold text-[#1a0f0a] bg-gradient-to-r from-amber-200 via-amber-100 to-amber-300 hover:brightness-105 active:scale-95 transition-all flex items-center gap-1 whitespace-nowrap shrink-0 shadow-[0_2px_12px_rgba(251,191,36,0.3)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.site.uploadButton}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
