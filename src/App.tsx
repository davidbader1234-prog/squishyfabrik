import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, Volume2, X } from 'lucide-react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { fireplaceAudio } from './audio/fireplaceAudio';
import { FireplaceScene } from './components/FireplaceScene';
import { HomeFeed } from './components/HomeFeed';
import { LiquidGlassNavBar } from './components/LiquidGlassNavBar';
import { LiquidGlassPanels } from './components/LiquidGlassPanels';
import { LiveStatsBar } from './components/LiveStatsBar';
import { PostDetailModal } from './components/PostDetailModal';
import { UploadPostModal } from './components/UploadPostModal';
import {
  ADMIN_AVATAR_URL,
  adjustCreatorFollowers,
  adjustPostLikesCount,
  auth,
  createUserAccount,
  deleteCreatorPost,
  deleteUserAccountData,
  fetchPosts,
  isVerifiedGoogleAdmin,
  loadUserAccount,
  recordCreatorFileDownload,
  registerCreatorWithEmail,
  reloadCurrentUser,
  resendVerificationEmail,
  signInCreatorWithEmail,
  signInWithGoogle,
  signOutUser,
  subscribePublicCreatorStats,
  updateUserAccount,
} from './firebase';
import { getTranslations, resolveLanguageCode } from './i18n';
import { CreatorPost, FireplaceSettings, NavTab, UserProfile } from './types';

const SETTINGS_KEY = 'kaminabend_settings_v4';
const FAVORITES_KEY = 'kaminabend_favorites_v1';
const FOLLOWING_KEY = 'kaminabend_following_v1';
const SAVED_POSTS_KEY = 'kaminabend_magic_gallery_v1';
const PROFILE_KEY = 'kaminabend_profile_v3';

const DEFAULT_SETTINGS: FireplaceSettings = {
  language: 'auto',
  roomId: 'classic',
  intensity: 'cozy',
  mood: 'classic',
  soundEnabled: true,
  volume: 0.24,
  winterWind: false,
  snowfall: true,
  roomWarmth: 0.78,
  treeLightsIntensity: 0.85,
  sleepTimerSeconds: null,
};

const DEFAULT_PROFILE: UserProfile = {
  name: 'Weihnachtsgast',
  firstName: '',
  lastName: '',
  birthDate: '',
  avatarUrl: '',
  isAdmin: false,
  cozyMinutes: 12,
  sessionsCount: 1,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');

  const [settings, setSettings] = useState<FireplaceSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_SETTINGS;
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage errors
    }
    return ['alpenhuette-tannen', 'gluehwein-klassisch'];
  });

  const [followingIds, setFollowingIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FOLLOWING_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [savedPostIds, setSavedPostIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_POSTS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as UserProfile;
        return {
          ...DEFAULT_PROFILE,
          ...parsed,
          sessionsCount: (parsed.sessionsCount || 0) + 1,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_PROFILE;
  });

  const [posts, setPosts] = useState<CreatorPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<CreatorPost | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudDocExists, setCloudDocExists] = useState(false);
  const [creatorStats, setCreatorStats] = useState({ followersCount: 0, downloadsCount: 0 });
  const [guestDownloadsCount, setGuestDownloadsCount] = useState(0);

  const [remainingTimerSeconds, setRemainingTimerSeconds] = useState<number | null>(null);
  const [timerCompletedOpen, setTimerCompletedOpen] = useState(false);
  const [fireExtinguished, setFireExtinguished] = useState(false);
  const audioUnlockedRef = useRef(false);
  const skipNextSyncRef = useRef(false);

  const latestStateRef = useRef({
    settings,
    profile,
    favorites,
    followingIds,
    savedPostIds,
  });
  latestStateRef.current = {
    settings,
    profile,
    favorites,
    followingIds,
    savedPostIds,
  };

  const t = getTranslations(settings.language);
  const resolvedLang = resolveLanguageCode(settings.language);

  // Sync <html lang> and RTL direction cleanly
  useEffect(() => {
    document.documentElement.lang = resolvedLang;
    document.documentElement.dir = resolvedLang === 'ar' ? 'rtl' : 'ltr';
  }, [resolvedLang]);

  // Anti-copy and anti-zoom global protection
  useEffect(() => {
    const isEditable = (target: EventTarget | null) =>
      target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

    const handleCopyOrCut = (e: ClipboardEvent) => {
      if (!isEditable(e.target)) {
        e.preventDefault();
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (!isEditable(e.target)) {
        e.preventDefault();
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0')
      ) {
        e.preventDefault();
      }
    };

    const preventGesture = (e: Event) => {
      e.preventDefault();
    };

    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('gesturestart', preventGesture, { passive: false });
    window.addEventListener('gesturechange', preventGesture, { passive: false });
    window.addEventListener('gestureend', preventGesture, { passive: false });

    return () => {
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('gesturestart', preventGesture);
      window.removeEventListener('gesturechange', preventGesture);
      window.removeEventListener('gestureend', preventGesture);
    };
  }, []);

  // Load initial public Creator Feed
  useEffect(() => {
    let active = true;
    setPostsLoading(true);
    void fetchPosts(30)
      .then((loaded) => {
        if (active) setPosts(loaded);
      })
      .catch(() => {
        if (active) setPosts([]);
      })
      .finally(() => {
        if (active) setPostsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const syncSignedInAccount = useCallback(async (user: User) => {
    if (!user.emailVerified) {
      setCloudDocExists(false);
      return;
    }

    const admin = isVerifiedGoogleAdmin(user);
    try {
      const existingDoc = await loadUserAccount(user.uid);
      if (existingDoc) {
        skipNextSyncRef.current = true;
        setCloudDocExists(true);
        setSettings((prev) => ({
          ...prev,
          language: existingDoc.language || prev.language,
          roomId: existingDoc.roomId,
          intensity: existingDoc.intensity,
          mood: existingDoc.mood,
          soundEnabled: existingDoc.soundEnabled,
          volume: existingDoc.volume,
          winterWind: existingDoc.winterWind,
          snowfall: existingDoc.snowfall,
          roomWarmth: existingDoc.roomWarmth,
          treeLightsIntensity: existingDoc.treeLightsIntensity,
        }));
        setFavorites(existingDoc.favorites || []);
        setFollowingIds(existingDoc.followingIds || []);
        setSavedPostIds(existingDoc.savedPostIds || []);

        const enforcedName = admin ? 'Admin' : existingDoc.displayName;
        const enforcedAvatar = admin
          ? ADMIN_AVATAR_URL
          : existingDoc.avatarUrl || user.photoURL || '';
        setProfile({
          name: enforcedName,
          firstName: existingDoc.firstName || '',
          lastName: existingDoc.lastName || '',
          birthDate: existingDoc.birthDate || '',
          avatarUrl: enforcedAvatar,
          isAdmin: admin,
          cozyMinutes: existingDoc.cozyMinutes,
          sessionsCount: existingDoc.sessionsCount + 1,
        });
      } else {
        const curr = latestStateRef.current;
        const initialProfile: UserProfile = {
          ...curr.profile,
          name: admin
            ? 'Admin'
            : (user.displayName || curr.profile.name || 'Creator').slice(0, 40),
          avatarUrl: admin
            ? ADMIN_AVATAR_URL
            : curr.profile.avatarUrl || user.photoURL || '',
          isAdmin: admin,
        };
        await createUserAccount(
          user,
          initialProfile,
          curr.settings,
          curr.favorites,
          curr.followingIds,
          curr.savedPostIds
        );
        setProfile(initialProfile);
        setCloudDocExists(true);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        setCloudDocExists(false);
        setProfile((prev) => ({ ...prev, isAdmin: false }));
        return;
      }

      void syncSignedInAccount(user);
    });

    return () => unsubscribe();
  }, [syncSignedInAccount]);

  // Subscribe to creator follower & file-download stats when signed in
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) {
      setCreatorStats({ followersCount: 0, downloadsCount: 0 });
      setGuestDownloadsCount(0);
      return;
    }

    const unsub = subscribePublicCreatorStats(authUser.uid, setCreatorStats);
    return () => unsub();
  }, [authUser]);

  useEffect(() => {
    if (!authUser) return;
    let active = true;
    void fetch(`/api/downloads/creator/${encodeURIComponent(authUser.uid)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { guestDownloads?: number } | null) => {
        if (active && data && typeof data.guestDownloads === 'number') {
          setGuestDownloadsCount(Math.max(0, data.guestDownloads));
        }
      })
      .catch(() => {
        // Ignore transient network errors
      });
    return () => {
      active = false;
    };
  }, [authUser, activeTab]);

  // Debounced cloud sync (>= 1.2s) when verified user is signed in
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified || !cloudDocExists) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void updateUserAccount(
        authUser,
        profile,
        settings,
        favorites,
        followingIds,
        savedPostIds
      ).catch((err) => {
        console.error(err);
      });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [
    authReady,
    authUser,
    cloudDocExists,
    profile,
    settings,
    favorites,
    followingIds,
    savedPostIds,
  ]);

  // Unlock audio cleanly on first gesture
  useEffect(() => {
    const unlock = () => {
      if (audioUnlockedRef.current) return;
      void fireplaceAudio.unlockAndStart().then((running) => {
        if (running) {
          audioUnlockedRef.current = true;
        }
      });
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      fireplaceAudio.dispose();
    };
  }, []);

  useEffect(() => {
    fireplaceAudio.updateSettings({
      soundEnabled: settings.soundEnabled,
      volume: settings.volume,
      intensity: settings.intensity,
      winterWind: settings.winterWind,
    });
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(FOLLOWING_KEY, JSON.stringify(followingIds));
    } catch {
      // Ignore
    }
  }, [followingIds]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_POSTS_KEY, JSON.stringify(savedPostIds));
    } catch {
      // Ignore
    }
  }, [savedPostIds]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore
    }
  }, [profile]);

  useEffect(() => {
    const minuteId = window.setInterval(() => {
      setProfile((prev) => ({
        ...prev,
        cozyMinutes: prev.cozyMinutes + 1,
      }));
    }, 60000);
    return () => clearInterval(minuteId);
  }, []);

  useEffect(() => {
    if (settings.sleepTimerSeconds === null || settings.sleepTimerSeconds <= 0) {
      setRemainingTimerSeconds(null);
      return;
    }

    setTimerCompletedOpen(false);
    setRemainingTimerSeconds(settings.sleepTimerSeconds);

    const interval = window.setInterval(() => {
      setRemainingTimerSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          fireplaceAudio.playSleepEndChime();
          setFireExtinguished(true);
          setTimerCompletedOpen(true);
          setSettings((s) => ({
            ...s,
            soundEnabled: false,
            sleepTimerSeconds: null,
          }));
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [settings.sleepTimerSeconds]);

  const handleUpdateSettings = useCallback((patch: Partial<FireplaceSettings>) => {
    void fireplaceAudio.unlockAndStart();
    if (patch.soundEnabled === true || patch.intensity !== undefined) {
      setFireExtinguished(false);
    }
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 20) return prev;
      return [...prev, id];
    });
  }, []);

  const handleToggleFollowCreator = useCallback(
    (authorId: string) => {
      const currentlyFollowing = followingIds.includes(authorId);
      setFollowingIds((prev) => {
        if (prev.includes(authorId)) return prev.filter((id) => id !== authorId);
        if (prev.length >= 50) return prev;
        return [...prev, authorId];
      });
      if (authUser?.emailVerified) {
        void adjustCreatorFollowers(authorId, currentlyFollowing ? -1 : 1).catch(() => {});
      }
    },
    [authUser, followingIds]
  );

  const handleToggleSavePost = useCallback(
    (postId: string) => {
      const currentlySaved = savedPostIds.includes(postId);
      setSavedPostIds((prev) => {
        if (prev.includes(postId)) return prev.filter((id) => id !== postId);
        if (prev.length >= 50) return prev;
        return [...prev, postId];
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, likesCount: Math.max(0, p.likesCount + (currentlySaved ? -1 : 1)) }
            : p
        )
      );
      if (authUser?.emailVerified) {
        void adjustPostLikesCount(postId, currentlySaved ? -1 : 1).catch(() => {});
      }
    },
    [authUser, savedPostIds]
  );

  const handleSignInGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError(t.account.authError);
    } finally {
      setAuthLoading(false);
    }
  }, [t.account.authError]);

  const handleRegisterCreator = useCallback(
    async (params: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      birthDate: string;
      avatarUrl: string;
    }) => {
      setAuthError(null);
      setAuthLoading(true);
      try {
        const fullName = `${params.firstName.trim()} ${params.lastName.trim()}`.trim().slice(0, 40);
        setProfile((prev) => ({
          ...prev,
          name: fullName,
          firstName: params.firstName.trim().slice(0, 40),
          lastName: params.lastName.trim().slice(0, 40),
          birthDate: params.birthDate,
          avatarUrl: params.avatarUrl,
          isAdmin: false,
        }));
        await registerCreatorWithEmail(params);
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const handleSignInCreatorEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInCreatorWithEmail(email, password);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleReloadVerification = useCallback(async () => {
    const refreshed = await reloadCurrentUser();
    if (refreshed && refreshed.emailVerified) {
      setAuthUser({ ...refreshed } as User);
      await syncSignedInAccount(refreshed);
    }
  }, [syncSignedInAccount]);

  const handleResendVerification = useCallback(async () => {
    await resendVerificationEmail();
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    await signOutUser();
  }, []);

  const handleResetAccountData = useCallback(async () => {
    if (!authUser) return;
    await deleteUserAccountData(authUser.uid);
    const admin = isVerifiedGoogleAdmin(authUser);
    setSettings(DEFAULT_SETTINGS);
    setFavorites(['alpenhuette-tannen', 'gluehwein-klassisch']);
    setFollowingIds([]);
    setSavedPostIds([]);
    const resetProfile: UserProfile = {
      name: admin ? 'Admin' : (authUser.displayName || 'Creator').slice(0, 40),
      firstName: '',
      lastName: '',
      birthDate: '',
      avatarUrl: admin ? ADMIN_AVATAR_URL : authUser.photoURL || '',
      isAdmin: admin,
      cozyMinutes: 0,
      sessionsCount: 1,
    };
    setProfile(resetProfile);
    if (authUser.emailVerified) {
      await createUserAccount(
        authUser,
        resetProfile,
        DEFAULT_SETTINGS,
        ['alpenhuette-tannen', 'gluehwein-klassisch'],
        [],
        []
      );
    }
  }, [authUser]);

  const handleUploadButtonClick = useCallback(() => {
    if (!authUser) {
      setActiveTab('account');
      return;
    }
    setUploadModalOpen(true);
  }, [authUser]);

  const handleDeletePost = useCallback(async (postId: string) => {
    await deleteCreatorPost(postId);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setSelectedPost(null);
  }, []);

  const handleFileDownloaded = useCallback(
    async (postId: string, authorId: string) => {
      const mode = await recordCreatorFileDownload(postId, authorId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, downloadsCount: (p.downloadsCount || 0) + 1 } : p
        )
      );
      if (mode === 'guest' && authUser?.uid === authorId) {
        setGuestDownloadsCount((prev) => prev + 1);
      }
    },
    [authUser?.uid]
  );

  const ownPostsDownloadsSum = authUser
    ? posts
        .filter((p) => p.authorId === authUser.uid)
        .reduce((sum, p) => sum + (p.downloadsCount || 0), 0)
    : 0;
  const totalFileDownloadsCount =
    Math.max(creatorStats.downloadsCount, ownPostsDownloadsSum) + guestDownloadsCount;

  const handleStokeFire = useCallback(() => {
    setFireExtinguished(false);
    setSettings((s) => (s.soundEnabled ? s : { ...s, soundEnabled: true }));
    void fireplaceAudio.unlockAndStart().then((ok) => {
      if (ok) fireplaceAudio.stokeFire();
    });
  }, []);

  const handleTreeWobble = useCallback(() => {
    void fireplaceAudio.unlockAndStart().then((ok) => {
      if (ok) fireplaceAudio.playTreeWobbleChime();
    });
  }, []);

  const handleSlideStep = useCallback(() => {
    void fireplaceAudio.unlockAndStart().then((ok) => {
      if (ok) fireplaceAudio.playGlassTick();
    });
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden">
      <FireplaceScene
        roomId={settings.roomId}
        intensity={settings.intensity}
        mood={settings.mood}
        snowfall={settings.snowfall}
        roomWarmth={settings.roomWarmth}
        treeLightsIntensity={settings.treeLightsIntensity}
        fireExtinguished={fireExtinguished}
        onStoke={handleStokeFire}
        onTreeWobble={handleTreeWobble}
      />

      <LiveStatsBar
        language={settings.language}
        showUploadButton={activeTab === 'home'}
        onUploadClick={handleUploadButtonClick}
      />

      {activeTab === 'home' && (
        <HomeFeed
          posts={posts}
          loading={postsLoading}
          language={settings.language}
          followingIds={followingIds}
          savedPostIds={savedPostIds}
          onOpenPost={(post) => setSelectedPost(post)}
          onToggleFollow={handleToggleFollowCreator}
          onToggleSave={handleToggleSavePost}
        />
      )}

      <LiquidGlassPanels
        activeTab={activeTab}
        onCloseToHome={() => setActiveTab('home')}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        favorites={favorites}
        onToggleFavorite={handleToggleFavorite}
        posts={posts}
        savedPostIds={savedPostIds}
        onOpenPost={(post) => setSelectedPost(post)}
        onToggleSavePost={handleToggleSavePost}
        profile={profile}
        followersCount={creatorStats.followersCount}
        fileDownloadsCount={totalFileDownloadsCount}
        onUpdateProfileName={(name) => setProfile((p) => ({ ...p, name }))}
        remainingTimerSeconds={remainingTimerSeconds}
        authUser={authUser}
        authLoading={authLoading}
        authError={authError}
        onSignInGoogle={() => void handleSignInGoogle()}
        onRegisterCreator={handleRegisterCreator}
        onSignInCreatorEmail={handleSignInCreatorEmail}
        onReloadVerification={handleReloadVerification}
        onResendVerification={handleResendVerification}
        onSignOut={() => void handleSignOut()}
        onResetAccountData={() => void handleResetAccountData()}
      />

      <LiquidGlassNavBar
        activeTab={activeTab}
        language={settings.language}
        onSelectTab={setActiveTab}
        onSlideStep={handleSlideStep}
      />

      <UploadPostModal
        open={uploadModalOpen}
        language={settings.language}
        user={authUser}
        profile={profile}
        onClose={() => setUploadModalOpen(false)}
        onGoToCreatorAuth={() => setActiveTab('account')}
        onPublished={(newPost) => {
          setPosts((prev) => [newPost, ...prev]);
          setActiveTab('home');
        }}
      />

      <PostDetailModal
        post={selectedPost}
        language={settings.language}
        currentUid={authUser?.uid ?? null}
        isAdmin={profile.isAdmin}
        isFollowing={selectedPost ? followingIds.includes(selectedPost.authorId) : false}
        isSaved={selectedPost ? savedPostIds.includes(selectedPost.id) : false}
        onClose={() => setSelectedPost(null)}
        onToggleFollow={handleToggleFollowCreator}
        onToggleSave={handleToggleSavePost}
        onFileDownloaded={(postId, authorId) => void handleFileDownloaded(postId, authorId)}
        onDeletePost={(id) => void handleDeletePost(id)}
      />

      {/* Sleep Timer Completed Overlay */}
      {timerCompletedOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm">
          <div className="liquid-glass-panel relative w-full max-w-[390px] rounded-[28px] p-6 text-center space-y-4">
            <button
              type="button"
              onClick={() => setTimerCompletedOpen(false)}
              aria-label={t.settings.timerEndedClose}
              className="absolute right-4 top-4 w-9 h-9 flex items-center justify-center rounded-full text-amber-100/70 hover:text-amber-50 hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-300/18 border border-amber-200/35 flex items-center justify-center text-amber-200 shadow-[0_0_25px_rgba(251,191,36,0.3)]">
              <Sparkles className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#fff7eb]">
                {t.settings.timerEndedTitle}
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-amber-100/80">
                {t.settings.timerEndedBody}
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setFireExtinguished(false);
                  setSettings((s) => ({ ...s, soundEnabled: true }));
                  setTimerCompletedOpen(false);
                }}
                className="flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold text-[#1a0f0a] bg-gradient-to-r from-amber-200 via-amber-100 to-amber-300 hover:brightness-105 transition-all flex items-center justify-center gap-1.5"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{t.settings.timerEndedContinue}</span>
              </button>
              <button
                type="button"
                onClick={() => setTimerCompletedOpen(false)}
                className="py-2.5 px-4 rounded-xl text-xs font-medium text-amber-100 bg-white/10 hover:bg-white/16 transition-colors"
              >
                {t.settings.timerEndedClose}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
