import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bookmark,
  Camera,
  Check,
  Crown,
  Flame,
  FolderOpen,
  Globe,
  Heart,
  Home as HomeIcon,
  LogIn,
  LogOut,
  MailCheck,
  Snowflake,
  Sparkles,
  Timer,
  Trash2,
  Trees,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { COZY_CATALOG } from '../data/cozyCatalog';
import { ROOMS, getRoomById } from '../data/rooms';
import {
  WORLD_LANGUAGE_CODES,
  getNativeLanguageName,
  getTranslations,
  pickLocalized,
  pickLocalizedList,
} from '../i18n';
import {
  CozySearchItem,
  CreatorPost,
  FireIntensity,
  FireplaceSettings,
  HearthMood,
  NavTab,
  UserProfile,
} from '../types';
import { compressImageFile } from '../utils/media';
import {
  ChristmasAccountIcon,
  ChristmasSearchIcon,
  ChristmasSettingsIcon,
} from './ChristmasIcons';
import { SleepTimerWheel } from './SleepTimerWheel';

interface LiquidGlassPanelsProps {
  activeTab: NavTab;
  onCloseToHome: () => void;
  settings: FireplaceSettings;
  onUpdateSettings: (patch: Partial<FireplaceSettings>) => void;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  posts: CreatorPost[];
  savedPostIds: string[];
  onOpenPost: (post: CreatorPost) => void;
  onToggleSavePost: (postId: string) => void;
  profile: UserProfile;
  followersCount: number;
  fileDownloadsCount: number;
  onUpdateProfileName: (name: string) => void;
  remainingTimerSeconds: number | null;
  authUser: User | null;
  authLoading: boolean;
  authError: string | null;
  onSignInGoogle: () => void;
  onRegisterCreator: (params: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    birthDate: string;
    avatarUrl: string;
  }) => Promise<void>;
  onSignInCreatorEmail: (email: string, password: string) => Promise<void>;
  onReloadVerification: () => Promise<void>;
  onResendVerification: () => Promise<void>;
  onSignOut: () => void;
  onResetAccountData: () => void;
}

export const LiquidGlassPanels: React.FC<LiquidGlassPanelsProps> = ({
  activeTab,
  onCloseToHome,
  settings,
  onUpdateSettings,
  favorites,
  onToggleFavorite,
  posts,
  savedPostIds,
  onOpenPost,
  onToggleSavePost,
  profile,
  followersCount,
  fileDownloadsCount,
  onUpdateProfileName,
  remainingTimerSeconds,
  authUser,
  authLoading,
  authError,
  onSignInGoogle,
  onRegisterCreator,
  onSignInCreatorEmail,
  onReloadVerification,
  onResendVerification,
  onSignOut,
  onResetAccountData,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    'alle' | 'anzeigen' | 'kamin' | 'rezepte' | 'klaenge'
  >('alle');
  const [expandedRecipeId, setExpandedRecipeId] = useState<string | null>(null);
  const [appliedItemId, setAppliedItemId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);

  // Creator registration / login form state
  const [creatorAuthMode, setCreatorAuthMode] = useState<'register' | 'login'>('register');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [repeatPasswordInput, setRepeatPasswordInput] = useState('');
  const [avatarDraft, setAvatarDraft] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);

  const lang = settings.language;
  const t = getTranslations(lang);
  const activeRoom = getRoomById(settings.roomId);

  const filteredPosts = useMemo(() => {
    if (categoryFilter !== 'alle' && categoryFilter !== 'anzeigen') return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.fileNames.some((fn) => fn.toLowerCase().includes(q))
    );
  }, [posts, searchQuery, categoryFilter]);

  const filteredItems = useMemo(() => {
    if (categoryFilter === 'anzeigen') return [];
    const q = searchQuery.trim().toLowerCase();
    return COZY_CATALOG.filter((item) => {
      const matchesCat = categoryFilter === 'alle' || item.category === categoryFilter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        pickLocalized(item.title, lang).toLowerCase().includes(q) ||
        pickLocalized(item.description, lang).toLowerCase().includes(q) ||
        pickLocalized(item.subtitle, lang).toLowerCase().includes(q)
      );
    });
  }, [searchQuery, categoryFilter, lang]);

  const savedItems = useMemo(
    () => COZY_CATALOG.filter((item) => favorites.includes(item.id)),
    [favorites]
  );

  const magicGalleryPosts = useMemo(
    () => posts.filter((p) => savedPostIds.includes(p.id)),
    [posts, savedPostIds]
  );

  if (activeTab === 'home') return null;

  const handleApplyCatalogItem = (item: CozySearchItem) => {
    if (item.category === 'rezepte') {
      setExpandedRecipeId((prev) => (prev === item.id ? null : item.id));
      return;
    }

    const patch: Partial<FireplaceSettings> = {};
    if (item.applyIntensity) patch.intensity = item.applyIntensity;
    if (item.applyMood) patch.mood = item.applyMood;
    if (item.applyRoomId) patch.roomId = item.applyRoomId;
    if (typeof item.applyWinterWind === 'boolean') patch.winterWind = item.applyWinterWind;

    onUpdateSettings(patch);
    setAppliedItemId(item.id);
    window.setTimeout(() => {
      setAppliedItemId((curr) => (curr === item.id ? null : curr));
    }, 1800);
  };

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const saveProfileName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim().slice(0, 40);
    if (cleaned && (profile.isAdmin || cleaned.toLowerCase() !== 'admin')) {
      onUpdateProfileName(cleaned);
    }
    setEditingName(false);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 360, 0.78);
      setAvatarDraft(compressed);
    } catch {
      setFormError(t.account.errMissingPhoto);
    }
  };

  const handleCreatorFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (creatorAuthMode === 'register') {
      if (!firstName.trim() || !lastName.trim() || !birthDate.trim() || !emailInput.trim()) {
        setFormError(t.account.errMissingFields);
        return;
      }
      if (passwordInput.length < 6) {
        setFormError(t.account.errPasswordWeak);
        return;
      }
      if (passwordInput !== repeatPasswordInput) {
        setFormError(t.account.errPasswordMismatch);
        return;
      }
      if (!avatarDraft) {
        setFormError(t.account.errMissingPhoto);
        return;
      }
      try {
        await onRegisterCreator({
          email: emailInput,
          password: passwordInput,
          firstName,
          lastName,
          birthDate,
          avatarUrl: avatarDraft,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('ADMIN_RESERVED')) {
          setFormError(t.account.errAdminReserved);
        } else if (msg.includes('operation-not-allowed')) {
          setFormError(t.account.errEmailSignupDisabled);
        } else {
          setFormError(t.account.authError);
        }
      }
    } else {
      if (!emailInput.trim() || !passwordInput) {
        setFormError(t.account.errMissingFields);
        return;
      }
      try {
        await onSignInCreatorEmail(emailInput, passwordInput);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('ADMIN_RESERVED')) {
          setFormError(t.account.errAdminReserved);
        } else if (msg.includes('operation-not-allowed')) {
          setFormError(t.account.errEmailSignupDisabled);
        } else {
          setFormError(t.account.authError);
        }
      }
    }
  };

  const intensityOptions: { id: FireIntensity; label: string }[] = [
    { id: 'gentle', label: t.settings.intensityGentle },
    { id: 'cozy', label: t.settings.intensityCozy },
    { id: 'roaring', label: t.settings.intensityRoaring },
  ];

  const moodOptions: { id: HearthMood; label: string }[] = [
    { id: 'classic', label: t.settings.moodClassic },
    { id: 'amber', label: t.settings.moodAmber },
    { id: 'pine', label: t.settings.moodPine },
  ];

  const displayAvatar = profile.avatarUrl || authUser?.photoURL || '';

  return (
    <div className="fixed inset-x-0 top-16 sm:top-20 bottom-24 sm:bottom-28 z-30 flex items-end justify-center px-3 sm:px-6 pointer-events-none">
      <section
        aria-label={
          activeTab === 'search'
            ? t.panels.searchTitle
            : activeTab === 'settings'
            ? t.panels.settingsTitle
            : t.panels.accountTitle
        }
        className="liquid-glass-panel pointer-events-auto w-full max-w-[560px] max-h-full rounded-[28px] flex flex-col overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 pt-4 pb-3 border-b border-amber-100/12">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-amber-200 shrink-0">
              {activeTab === 'search' && <ChristmasSearchIcon active className="w-5 h-5" />}
              {activeTab === 'settings' && <ChristmasSettingsIcon active className="w-5 h-5" />}
              {activeTab === 'account' && <ChristmasAccountIcon active className="w-5 h-5" />}
            </span>
            <h2 className="font-display text-2xl sm:text-[26px] font-semibold tracking-wide text-[#fff6e8] truncate">
              {activeTab === 'search' && t.panels.searchTitle}
              {activeTab === 'settings' && t.panels.settingsTitle}
              {activeTab === 'account' && t.panels.accountTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCloseToHome}
            aria-label={t.panels.closeAria}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-amber-100/75 hover:text-amber-50 hover:bg-amber-100/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="cozy-scroll flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-5">
          {/* ================= SUCHE ================= */}
          {activeTab === 'search' && (
            <>
              <div className="relative">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.search.placeholder}
                  className="w-full h-11 pl-4 pr-10 rounded-xl bg-black/30 border border-amber-100/18 text-sm text-[#fff7eb] placeholder:text-amber-100/45 focus:outline-none focus:border-amber-300/60 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t.search.clearAria}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-lg text-amber-100/65 hover:text-amber-50"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-black/25 border border-amber-100/10 overflow-x-auto">
                {(
                  [
                    { id: 'alle', label: t.search.filterAll },
                    { id: 'anzeigen', label: t.search.filterPosts },
                    { id: 'kamin', label: t.search.filterFire },
                    { id: 'rezepte', label: t.search.filterRecipes },
                    { id: 'klaenge', label: t.search.filterSounds },
                  ] as const
                ).map((tab) => {
                  const active = categoryFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategoryFilter(tab.id)}
                      className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-amber-200/20 text-amber-50 shadow-sm'
                          : 'text-amber-100/65 hover:text-amber-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {filteredPosts.length === 0 && filteredItems.length === 0 ? (
                <div className="py-8 text-center text-sm text-amber-100/65">{t.search.empty}</div>
              ) : (
                <div className="space-y-4">
                  {/* Creator Posts matching search */}
                  {filteredPosts.length > 0 && (
                    <div className="space-y-2.5">
                      {filteredPosts.map((post) => {
                        const saved = savedPostIds.includes(post.id);
                        return (
                          <div
                            key={post.id}
                            className="rounded-2xl bg-black/28 border border-amber-100/14 p-3 flex items-center gap-3 hover:border-amber-200/35 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => onOpenPost(post)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left"
                            >
                              {post.images[0] ? (
                                <img
                                  src={post.images[0]}
                                  alt={post.title}
                                  className="w-16 h-14 rounded-xl object-cover shrink-0 border border-amber-100/15"
                                />
                              ) : (
                                <div className="w-16 h-14 rounded-xl bg-amber-300/15 shrink-0" />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 text-[11px] text-amber-200/80">
                                  <span className="truncate">{post.authorName}</span>
                                  <span>·</span>
                                  <span className="tabular-nums shrink-0">
                                    {post.fileCount} {t.search.filesCount}
                                  </span>
                                </div>
                                <div className="text-sm font-semibold text-[#fff7eb] truncate">
                                  {post.title}
                                </div>
                                <div className="text-xs text-amber-100/70 truncate">
                                  {post.description}
                                </div>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleSavePost(post.id)}
                              aria-label={t.actions.saveGallery}
                              className={`p-2 rounded-lg shrink-0 ${
                                saved ? 'text-rose-300' : 'text-amber-100/55 hover:text-amber-100'
                              }`}
                            >
                              <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenPost(post)}
                              aria-label={t.actions.viewPost}
                              className="p-2 rounded-lg bg-amber-300/18 text-amber-100 hover:bg-amber-300/28 shrink-0"
                            >
                              <FolderOpen className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Cozy Fireplace Catalog */}
                  {filteredItems.length > 0 && (
                    <div className="divide-y divide-amber-100/10">
                      {filteredItems.map((item) => {
                        const isFav = favorites.includes(item.id);
                        const isExpanded = expandedRecipeId === item.id;
                        const isApplied = appliedItemId === item.id;

                        return (
                          <div key={item.id} className="py-3.5 first:pt-1 last:pb-1">
                            <div className="flex items-start justify-between gap-3">
                              <button
                                type="button"
                                onClick={() => handleApplyCatalogItem(item)}
                                className="flex-1 text-left group focus-visible:outline-none"
                              >
                                <div className="flex items-center gap-2 text-xs text-amber-200/75">
                                  <span>{pickLocalized(item.subtitle, lang)}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    {pickLocalized(item.durationOrPrep, lang)}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[15px] font-semibold text-[#fff7eb] group-hover:text-amber-200 transition-colors">
                                  {pickLocalized(item.title, lang)}
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-amber-100/72">
                                  {pickLocalized(item.description, lang)}
                                </p>
                              </button>

                              <div className="flex items-center gap-1 shrink-0 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleApplyCatalogItem(item)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 bg-amber-300/18 hover:bg-amber-300/28 text-amber-100 transition-colors"
                                >
                                  {item.category === 'rezepte'
                                    ? isExpanded
                                      ? t.search.recipeClose
                                      : t.search.recipeOpen
                                    : isApplied
                                    ? t.search.active
                                    : t.search.apply}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleFavorite(item.id)}
                                  aria-label={t.account.savedFavorites}
                                  className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg transition-colors ${
                                    isFav
                                      ? 'text-amber-300 bg-amber-300/15'
                                      : 'text-amber-100/55 hover:text-amber-100 hover:bg-white/5'
                                  }`}
                                >
                                  <Bookmark className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                                </button>
                              </div>
                            </div>

                            {isExpanded && item.ingredients && item.recipeSteps && (
                              <div className="mt-3 pt-3 border-t border-amber-100/10 space-y-2.5 text-xs text-amber-50/85">
                                <div>
                                  <span className="font-semibold text-amber-200">
                                    {t.search.ingredients}:{' '}
                                  </span>
                                  <span className="text-amber-100/80">
                                    {pickLocalizedList(item.ingredients, lang).join(' · ')}
                                  </span>
                                </div>
                                <ol className="space-y-1 text-amber-100/80 list-decimal list-inside">
                                  {pickLocalizedList(item.recipeSteps, lang).map((step, idx) => (
                                    <li key={idx}>{step}</li>
                                  ))}
                                </ol>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ================= EINSTELLUNGEN ================= */}
          {activeTab === 'settings' && (
            <div className="space-y-5">
              {/* Language Switcher (Auto + 24 World Languages) */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-100/85">
                  <Globe className="w-4 h-4 text-amber-300" />
                  <span>{t.settings.languageLabel}</span>
                </div>
                <select
                  value={settings.language}
                  onChange={(e) => onUpdateSettings({ language: e.target.value })}
                  aria-label={t.settings.languageLabel}
                  className="w-full h-11 px-3.5 rounded-xl bg-black/35 border border-amber-100/20 text-sm text-[#fff7eb] focus:outline-none focus:border-amber-300/60"
                >
                  <option value="auto" className="bg-[#1b100b] text-[#fff7eb]">
                    {t.settings.languageAuto}
                  </option>
                  {WORLD_LANGUAGE_CODES.map((code) => (
                    <option key={code} value={code} className="bg-[#1b100b] text-[#fff7eb]">
                      {getNativeLanguageName(code)} ({code.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              {/* Background Room Selector */}
              <div className="space-y-2.5 pt-3 border-t border-amber-100/10">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-100/85">
                  <HomeIcon className="w-4 h-4 text-amber-300" />
                  <span>{t.settings.roomLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {ROOMS.map((room) => {
                    const active = settings.roomId === room.id;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => onUpdateSettings({ roomId: room.id })}
                        className={`group relative rounded-2xl overflow-hidden text-left transition-all border ${
                          active
                            ? 'border-amber-300/85 ring-2 ring-amber-300/35'
                            : 'border-amber-100/15 hover:border-amber-200/45'
                        }`}
                      >
                        <div className="relative h-20 w-full overflow-hidden bg-black/40">
                          <img
                            src={room.imagePath}
                            alt={pickLocalized(room.name, lang)}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                          <div className="absolute inset-x-2.5 bottom-2">
                            <div className="text-xs font-semibold text-[#fff8ee] truncate">
                              {pickLocalized(room.name, lang)}
                            </div>
                            <div className="text-[10px] text-amber-100/75 truncate">
                              {pickLocalized(room.subtitle, lang)}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fire intensity */}
              <div className="space-y-2 pt-3 border-t border-amber-100/10">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-100/85">
                  <Flame className="w-4 h-4 text-amber-300" />
                  <span>{t.settings.fireIntensityLabel}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/25 border border-amber-100/10">
                  {intensityOptions.map((opt) => {
                    const active = settings.intensity === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ intensity: opt.id })}
                        className={`py-2 px-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-amber-300/22 text-amber-50 shadow-sm'
                            : 'text-amber-100/65 hover:text-amber-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Crackling audio + volume */}
              <div className="space-y-3 pt-3 border-t border-amber-100/10">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium text-[#fff6e8]">
                    {settings.soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-amber-300" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-amber-100/50" />
                    )}
                    {t.settings.soundCrackling}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.soundEnabled}
                    onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                      settings.soundEnabled ? 'bg-amber-400/75' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-[#fffaf2] shadow transition-transform duration-200 ${
                        settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-amber-100/65 w-24 truncate">
                    {t.settings.volume}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.volume * 100)}
                    onChange={(e) =>
                      onUpdateSettings({
                        volume: Number(e.target.value) / 100,
                        soundEnabled: Number(e.target.value) > 0,
                      })
                    }
                    className="hearth-slider flex-1"
                    aria-label={t.settings.volume}
                  />
                  <span className="text-xs tabular-nums text-amber-100/80 w-9 text-right">
                    {Math.round(settings.volume * 100)}%
                  </span>
                </div>
              </div>

              {/* Mood, warmth & Christmas tree lights */}
              <div className="space-y-3 pt-3 border-t border-amber-100/10">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-100/85">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>{t.settings.moodLabel}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/25 border border-amber-100/10">
                  {moodOptions.map((opt) => {
                    const active = settings.mood === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ mood: opt.id })}
                        className={`py-2 px-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-amber-300/22 text-amber-50 shadow-sm'
                            : 'text-amber-100/65 hover:text-amber-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <span className="text-xs text-amber-100/65 w-24 truncate">
                    {t.settings.warmth}
                  </span>
                  <input
                    type="range"
                    min={30}
                    max={100}
                    value={Math.round(settings.roomWarmth * 100)}
                    onChange={(e) => onUpdateSettings({ roomWarmth: Number(e.target.value) / 100 })}
                    className="hearth-slider flex-1"
                    aria-label={t.settings.warmth}
                  />
                  <span className="text-xs tabular-nums text-amber-100/80 w-9 text-right">
                    {Math.round(settings.roomWarmth * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1.5 text-xs text-amber-100/65 w-24 truncate">
                    <Trees className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span className="truncate">{t.settings.treeLights}</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.treeLightsIntensity * 100)}
                    onChange={(e) =>
                      onUpdateSettings({ treeLightsIntensity: Number(e.target.value) / 100 })
                    }
                    className="hearth-slider flex-1"
                    aria-label={t.settings.treeLights}
                  />
                  <span className="text-xs tabular-nums text-amber-100/80 w-9 text-right">
                    {Math.round(settings.treeLightsIntensity * 100)}%
                  </span>
                </div>
              </div>

              {/* Snow & Wind toggles */}
              <div className="space-y-2.5 pt-3 border-t border-amber-100/10">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-[#fff6e8]">
                    <Snowflake className="w-4 h-4 text-sky-200/85" />
                    {t.settings.snowfall}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.snowfall}
                    onClick={() => onUpdateSettings({ snowfall: !settings.snowfall })}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                      settings.snowfall ? 'bg-amber-400/75' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-[#fffaf2] shadow transition-transform duration-200 ${
                        settings.snowfall ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-[#fff6e8]">
                    <Wind className="w-4 h-4 text-amber-200/80" />
                    {t.settings.winterWind}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.winterWind}
                    onClick={() => onUpdateSettings({ winterWind: !settings.winterWind })}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                      settings.winterWind ? 'bg-amber-400/75' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-[#fffaf2] shadow transition-transform duration-200 ${
                        settings.winterWind ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Scrollable Sleep Timer Wheel */}
              <div className="space-y-3 pt-3 border-t border-amber-100/10">
                <div className="flex items-center justify-between text-xs font-medium text-amber-100/85">
                  <span className="flex items-center gap-2">
                    <Timer className="w-4 h-4 text-amber-300" />
                    {t.settings.sleepTimer}
                  </span>
                  {remainingTimerSeconds !== null && remainingTimerSeconds > 0 && (
                    <span className="tabular-nums text-amber-200">
                      {t.settings.timerRemaining} · {formatTimer(remainingTimerSeconds)}
                    </span>
                  )}
                </div>
                <SleepTimerWheel
                  remainingSeconds={remainingTimerSeconds}
                  labels={{
                    hours: t.settings.hoursShort,
                    minutes: t.settings.minutesShort,
                    seconds: t.settings.secondsShort,
                    start: t.settings.timerStart,
                    stop: t.settings.timerStop,
                  }}
                  onStartTimer={(totalSeconds) =>
                    onUpdateSettings({ sleepTimerSeconds: totalSeconds })
                  }
                  onStopTimer={() => onUpdateSettings({ sleepTimerSeconds: null })}
                />
              </div>
            </div>
          )}

          {/* ================= CREATOR / KONTO ================= */}
          {activeTab === 'account' && (
            <div className="space-y-5">
              {/* Creator Profile / Auth Card */}
              <div className="rounded-2xl bg-black/28 border border-amber-100/14 p-4 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {displayAvatar ? (
                      <img
                        src={displayAvatar}
                        alt={profile.name}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-12 h-12 rounded-full object-cover border border-amber-200/45 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-300/28 to-red-900/40 border border-amber-200/35 flex items-center justify-center shrink-0 text-amber-100">
                        <ChristmasAccountIcon active className="w-7 h-7" />
                      </div>
                    )}

                    <div className="min-w-0">
                      {editingName && !profile.isAdmin ? (
                        <form onSubmit={saveProfileName} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={nameDraft}
                            onChange={(e) => setNameDraft(e.target.value)}
                            maxLength={40}
                            autoFocus
                            className="h-8 px-2.5 rounded-lg bg-black/40 border border-amber-200/35 text-sm text-[#fff7eb] focus:outline-none w-36 sm:w-44"
                          />
                          <button
                            type="submit"
                            aria-label={t.account.save}
                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-amber-300/25 text-amber-100"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="text-base font-semibold text-[#fff7eb] truncate">
                              {profile.name}
                            </span>
                            {profile.isAdmin && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-200 bg-amber-400/20 px-2 py-0.5 rounded-md border border-amber-300/45">
                                <Crown className="w-3 h-3" />
                                {t.account.adminBadge}
                              </span>
                            )}
                          </div>
                          {authUser?.email && (
                            <div className="text-xs text-amber-100/75 truncate">
                              {authUser.email}
                            </div>
                          )}
                          <div className="text-[11px] text-amber-200/75 mt-0.5">
                            {authUser ? t.account.syncedCloud : t.account.localOnly}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {!editingName && !profile.isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(profile.name);
                        setEditingName(true);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-amber-100/85 hover:text-amber-50 bg-white/8 hover:bg-white/14 transition-colors whitespace-nowrap shrink-0"
                    >
                      {t.account.edit}
                    </button>
                  )}
                </div>

                {/* Email verification check banner for new Email/Password creators */}
                {authUser && !authUser.emailVerified && (
                  <div className="rounded-xl bg-amber-400/12 border border-amber-300/35 p-3 space-y-2.5 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-amber-100">
                      <MailCheck className="w-4 h-4 text-amber-300" />
                      <span>{t.account.verifyTitle}</span>
                    </div>
                    <p className="text-amber-100/80 leading-relaxed">{t.account.verifyDesc}</p>
                    {verifyFeedback && <p className="text-emerald-300">{verifyFeedback}</p>}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void onReloadVerification()}
                        className="px-3 py-1.5 rounded-lg bg-amber-300/25 text-amber-50 font-semibold hover:bg-amber-300/35"
                      >
                        {t.account.verifyCheckBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void onResendVerification().then(() =>
                            setVerifyFeedback(t.account.verifyDesc)
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-white/10 text-amber-100 hover:bg-white/16"
                      >
                        {t.account.verifyResendBtn}
                      </button>
                    </div>
                  </div>
                )}

                {!authUser ? (
                  <div className="pt-2 border-t border-amber-100/10 space-y-3.5">
                    <p className="text-xs text-amber-100/75 leading-relaxed">
                      {t.account.signInDesc}
                    </p>

                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={onSignInGoogle}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-[#1a0f0a] bg-gradient-to-r from-amber-200 via-amber-100 to-amber-300 hover:brightness-105 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{authLoading ? t.account.signingIn : t.account.signInGoogle}</span>
                    </button>

                    <div className="flex items-center gap-2 text-[11px] text-amber-100/50">
                      <div className="h-px flex-1 bg-amber-100/12" />
                      <span>{t.account.orEmailDivider}</span>
                      <div className="h-px flex-1 bg-amber-100/12" />
                    </div>

                    {/* Switch Register / Login */}
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/30 border border-amber-100/10">
                      <button
                        type="button"
                        onClick={() => {
                          setFormError(null);
                          setCreatorAuthMode('register');
                        }}
                        className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          creatorAuthMode === 'register'
                            ? 'bg-amber-300/22 text-amber-50'
                            : 'text-amber-100/65 hover:text-amber-50'
                        }`}
                      >
                        {t.account.tabRegister}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormError(null);
                          setCreatorAuthMode('login');
                        }}
                        className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          creatorAuthMode === 'login'
                            ? 'bg-amber-300/22 text-amber-50'
                            : 'text-amber-100/65 hover:text-amber-50'
                        }`}
                      >
                        {t.account.tabLogin}
                      </button>
                    </div>

                    <form onSubmit={handleCreatorFormSubmit} className="space-y-2.5">
                      {creatorAuthMode === 'register' && (
                        <>
                          {/* Required Profile Photo Upload */}
                          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-black/30 border border-amber-100/14">
                            {avatarDraft ? (
                              <img
                                src={avatarDraft}
                                alt=""
                                className="w-11 h-11 rounded-full object-cover border border-amber-300/50 shrink-0"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-full bg-white/8 border border-dashed border-amber-200/40 flex items-center justify-center text-amber-200 shrink-0">
                                <Camera className="w-4 h-4" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-medium text-[#fff7eb]">
                                {t.account.profilePhoto}
                              </div>
                              <div className="text-[10px] text-amber-100/60 truncate">
                                {t.account.photoRequiredHint}
                              </div>
                            </div>
                            <label className="px-3 py-1.5 rounded-lg bg-amber-300/20 hover:bg-amber-300/30 text-amber-100 text-xs font-medium cursor-pointer shrink-0">
                              <span>{t.account.choosePhoto}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleAvatarUpload}
                                className="hidden"
                              />
                            </label>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={firstName}
                              onChange={(e) => setFirstName(e.target.value)}
                              placeholder={t.account.firstName}
                              maxLength={40}
                              className="h-10 px-3 rounded-xl bg-black/35 border border-amber-100/16 text-xs text-[#fff7eb] placeholder:text-amber-100/45 focus:outline-none focus:border-amber-300/60"
                            />
                            <input
                              type="text"
                              value={lastName}
                              onChange={(e) => setLastName(e.target.value)}
                              placeholder={t.account.lastName}
                              maxLength={40}
                              className="h-10 px-3 rounded-xl bg-black/35 border border-amber-100/16 text-xs text-[#fff7eb] placeholder:text-amber-100/45 focus:outline-none focus:border-amber-300/60"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[11px] text-amber-100/65 px-1">
                              {t.account.birthDate}
                            </label>
                            <input
                              type="date"
                              value={birthDate}
                              onChange={(e) => setBirthDate(e.target.value)}
                              className="w-full h-10 px-3 rounded-xl bg-black/35 border border-amber-100/16 text-xs text-[#fff7eb] focus:outline-none focus:border-amber-300/60"
                            />
                          </div>
                        </>
                      )}

                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder={t.account.email}
                        className="w-full h-10 px-3 rounded-xl bg-black/35 border border-amber-100/16 text-xs text-[#fff7eb] placeholder:text-amber-100/45 focus:outline-none focus:border-amber-300/60"
                      />

                      <input
                        type="password"
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder={t.account.password}
                        className="w-full h-10 px-3 rounded-xl bg-black/35 border border-amber-100/16 text-xs text-[#fff7eb] placeholder:text-amber-100/45 focus:outline-none focus:border-amber-300/60"
                      />

                      {creatorAuthMode === 'register' && (
                        <input
                          type="password"
                          value={repeatPasswordInput}
                          onChange={(e) => setRepeatPasswordInput(e.target.value)}
                          placeholder={t.account.repeatPassword}
                          className="w-full h-10 px-3 rounded-xl bg-black/35 border border-amber-100/16 text-xs text-[#fff7eb] placeholder:text-amber-100/45 focus:outline-none focus:border-amber-300/60"
                        />
                      )}

                      {(formError || authError) && (
                        <div className="text-xs text-red-300/95 leading-relaxed">
                          {formError || authError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={authLoading}
                        className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-amber-50 bg-white/12 hover:bg-white/20 border border-amber-200/25 disabled:opacity-60 transition-all"
                      >
                        {creatorAuthMode === 'register'
                          ? t.account.registerBtn
                          : t.account.loginBtn}
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-amber-100/10 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={onResetAccountData}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-200/80 hover:text-red-100 hover:bg-red-500/15 transition-colors flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t.account.deleteCloudData}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-amber-100 bg-white/10 hover:bg-white/16 transition-colors flex items-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t.account.signOut}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Creator Follower & File Download stats when signed in */}
              {authUser && (
                <div className="grid grid-cols-2 gap-3 pb-4 border-b border-amber-100/12">
                  <div>
                    <div className="text-[11px] text-amber-100/65">{t.account.followersLabel}</div>
                    <div className="mt-0.5 text-2xl font-semibold tabular-nums text-[#fff7eb]">
                      {followersCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-amber-100/65">
                      {t.account.fileDownloadsLabel}
                    </div>
                    <div className="mt-0.5 text-2xl font-semibold tabular-nums text-amber-200">
                      {fileDownloadsCount}
                    </div>
                  </div>
                </div>
              )}

              {/* Quick summary stats */}
              <div className="grid grid-cols-3 gap-3 pb-4 border-b border-amber-100/12">
                <div>
                  <div className="text-[11px] text-amber-100/65">{t.account.evenings}</div>
                  <div className="mt-0.5 text-xl font-semibold tabular-nums text-[#fff7eb]">
                    {profile.sessionsCount}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-amber-100/65">{t.account.cozyMinutes}</div>
                  <div className="mt-0.5 text-xl font-semibold tabular-nums text-[#fff7eb]">
                    {profile.cozyMinutes} min
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-amber-100/65">{t.account.activeRoom}</div>
                  <div className="mt-1 text-xs font-medium text-amber-100 truncate">
                    {pickLocalized(activeRoom.name, lang)}
                  </div>
                </div>
              </div>

              {/* Magische Galerie (Hearted Posts) */}
              <div className="space-y-2.5 pb-4 border-b border-amber-100/12">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#fff6e8] flex items-center gap-1.5">
                    <Heart className="w-4 h-4 text-rose-300" fill="currentColor" />
                    <span>{t.account.magicGallery}</span>
                  </h3>
                  <span className="text-xs tabular-nums text-amber-100/65">
                    {magicGalleryPosts.length} {t.account.entriesCount}
                  </span>
                </div>

                {magicGalleryPosts.length === 0 ? (
                  <p className="text-xs leading-relaxed text-amber-100/65 py-1">
                    {t.account.noMagicGallery}
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {magicGalleryPosts.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => onOpenPost(post)}
                        className="group relative rounded-2xl overflow-hidden border border-amber-100/15 bg-black/35 text-left"
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden">
                          {post.images[0] && (
                            <img
                              src={post.images[0]}
                              alt={post.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          )}
                        </div>
                        <div className="p-2">
                          <div className="text-xs font-semibold text-[#fff7eb] truncate">
                            {post.title}
                          </div>
                          <div className="text-[10px] text-amber-100/65 truncate">
                            {post.authorName}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Saved bookmarks */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#fff6e8]">
                    {t.account.savedFavorites}
                  </h3>
                  <span className="text-xs tabular-nums text-amber-100/65">
                    {savedItems.length} {t.account.entriesCount}
                  </span>
                </div>

                {savedItems.length === 0 ? (
                  <p className="text-xs leading-relaxed text-amber-100/65 py-2">
                    {t.account.noFavorites}
                  </p>
                ) : (
                  <div className="divide-y divide-amber-100/10">
                    {savedItems.map((item) => {
                      const isExpanded = expandedRecipeId === item.id;
                      const isApplied = appliedItemId === item.id;
                      return (
                        <div key={item.id} className="py-2.5">
                          <div className="flex items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => handleApplyCatalogItem(item)}
                              className="text-left min-w-0 flex-1 group"
                            >
                              <div className="text-sm font-medium text-[#fff6e8] group-hover:text-amber-200 truncate">
                                {pickLocalized(item.title, lang)}
                              </div>
                              <div className="text-xs text-amber-100/65">
                                {pickLocalized(item.subtitle, lang)} ·{' '}
                                {pickLocalized(item.durationOrPrep, lang)}
                                {isApplied ? ` · ${t.search.active}` : ''}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleFavorite(item.id)}
                              aria-label={t.account.savedFavorites}
                              className="p-2 rounded-lg text-amber-300/80 hover:text-amber-200 hover:bg-white/5"
                            >
                              <Bookmark className="w-4 h-4" fill="currentColor" />
                            </button>
                          </div>
                          {isExpanded && item.ingredients && item.recipeSteps && (
                            <div className="mt-2.5 pt-2.5 border-t border-amber-100/10 space-y-2 text-xs text-amber-50/85">
                              <div>
                                <span className="font-semibold text-amber-200">
                                  {t.search.ingredients}:{' '}
                                </span>
                                <span className="text-amber-100/80">
                                  {pickLocalizedList(item.ingredients, lang).join(' · ')}
                                </span>
                              </div>
                              <ol className="space-y-1 text-amber-100/80 list-decimal list-inside">
                                {pickLocalizedList(item.recipeSteps, lang).map((step, idx) => (
                                  <li key={idx}>{step}</li>
                                ))}
                              </ol>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
