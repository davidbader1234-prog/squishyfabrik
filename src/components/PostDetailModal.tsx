import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  FileText,
  Heart,
  Loader2,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { fetchPostFiles } from '../firebase';
import { getTranslations } from '../i18n';
import { AppLanguage, CreatorPost, PostFileItem } from '../types';
import { formatBytes } from '../utils/media';
import { AnimatedDownloadButton, AnimatedPrintButton } from './AnimatedActionButtons';

interface PostDetailModalProps {
  post: CreatorPost | null;
  language: AppLanguage;
  currentUid: string | null;
  isAdmin: boolean;
  isFollowing: boolean;
  isSaved: boolean;
  onClose: () => void;
  onToggleFollow: (authorId: string) => void;
  onToggleSave: (postId: string) => void;
  onFileDownloaded?: (postId: string, authorId: string) => void;
  onDeletePost?: (postId: string) => void;
}

export const PostDetailModal: React.FC<PostDetailModalProps> = ({
  post,
  language,
  currentUid,
  isAdmin,
  isFollowing,
  isSaved,
  onClose,
  onToggleFollow,
  onToggleSave,
  onFileDownloaded,
  onDeletePost,
}) => {
  const t = getTranslations(language);
  const [files, setFiles] = useState<PostFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [viewerItem, setViewerItem] = useState<{ file: PostFileItem; blobUrl: string } | null>(null);

  useEffect(() => {
    if (!post) return;
    setActiveImageIdx(0);
    setFiles([]);
    setLoadingFiles(true);
    let cancelled = false;

    void fetchPostFiles(post.id)
      .then((loaded) => {
        if (!cancelled) setFiles(loaded);
      })
      .catch(() => {
        if (!cancelled) setFiles([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingFiles(false);
      });

    return () => {
      cancelled = true;
    };
  }, [post?.id]);

  useEffect(() => {
    return () => {
      if (viewerItem?.blobUrl) {
        URL.revokeObjectURL(viewerItem.blobUrl);
      }
    };
  }, [viewerItem]);

  if (!post) return null;

  const canDelete = Boolean(currentUid && (currentUid === post.authorId || isAdmin));

  const triggerBrowserSave = (blobUrl: string, fileName: string) => {
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = fileName;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleOpenFile = async (blob: Blob, file: PostFileItem) => {
    const isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);

    // 1. On iOS/iPadOS/Android touch devices, invoke native Share / Files sheet directly
    if (isTouchDevice) {
      try {
        const nativeFile = new File([blob], file.name, {
          type: file.mimeType || 'application/octet-stream',
        });
        if (
          typeof navigator !== 'undefined' &&
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [nativeFile] })
        ) {
          await navigator.share({
            files: [nativeFile],
            title: file.name,
          });
          return;
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    // 2. Open the file window (Quick-Look preview + trigger OS file save dialog)
    const blobUrl = URL.createObjectURL(blob);
    triggerBrowserSave(blobUrl, file.name);
    setViewerItem({ file, blobUrl });
  };

  const currentImage = post.images[activeImageIdx] || post.images[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-3 sm:px-6 bg-black/70 backdrop-blur-sm">
      <div className="liquid-glass-panel w-full max-w-[600px] max-h-[88vh] rounded-[28px] flex flex-col overflow-hidden">
        {/* Top Creator Header */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 pt-4 pb-3 border-b border-amber-100/12">
          <div className="flex items-center gap-3 min-w-0">
            {post.authorAvatarUrl ? (
              <img
                src={post.authorAvatarUrl}
                alt={post.authorName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-amber-200/40 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-amber-300/20 border border-amber-200/30 flex items-center justify-center text-sm font-semibold text-amber-100 shrink-0">
                {post.authorName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-[#fff7eb] truncate">
                  {post.authorName}
                </span>
                {post.authorIsAdmin && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-200 bg-amber-400/20 px-1.5 py-0.5 rounded-md border border-amber-300/40">
                    <Crown className="w-3 h-3" />
                    {t.account.adminBadge}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-amber-100/65 truncate">{post.title}</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canDelete && onDeletePost && (
              <button
                type="button"
                onClick={() => onDeletePost(post.id)}
                aria-label={t.actions.deletePost}
                className="w-9 h-9 rounded-full flex items-center justify-center text-red-300/80 hover:text-red-200 hover:bg-red-500/15 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.actions.close}
              className="w-9 h-9 rounded-full flex items-center justify-center text-amber-100/75 hover:text-amber-50 hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Detail Content */}
        <div className="cozy-scroll flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {/* Uploaded Images Gallery */}
          <div className="space-y-2.5">
            <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-black/45 border border-amber-100/15">
              {currentImage && (
                <img
                  src={currentImage}
                  alt={post.title}
                  className="w-full h-full object-contain bg-black/30"
                />
              )}
              {post.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIdx((i) => (i - 1 + post.images.length) % post.images.length)
                    }
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveImageIdx((i) => (i + 1) % post.images.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {post.images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {post.images.map((imgSrc, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-16 h-12 rounded-xl overflow-hidden border shrink-0 transition-all ${
                      idx === activeImageIdx
                        ? 'border-amber-300 ring-2 ring-amber-300/35'
                        : 'border-amber-100/15 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={imgSrc} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title & Description */}
          <div className="space-y-1.5">
            <h3 className="font-display text-2xl font-semibold text-[#fff7eb]">{post.title}</h3>
            {post.description && (
              <p className="text-xs sm:text-sm leading-relaxed text-amber-100/82 whitespace-pre-line">
                {post.description}
              </p>
            )}
          </div>

          {/* Follow & Magic Gallery Actions */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onToggleFollow(post.authorId)}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                isFollowing
                  ? 'bg-amber-300/24 text-amber-50 border border-amber-300/50'
                  : 'bg-white/10 hover:bg-white/16 text-amber-100 border border-amber-100/15'
              }`}
            >
              {isFollowing ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>{isFollowing ? t.actions.followingCreator : t.actions.followCreator}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(post.id)}
              className={`py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                isSaved
                  ? 'bg-rose-500/25 text-rose-100 border border-rose-300/50'
                  : 'bg-white/10 hover:bg-white/16 text-amber-100 border border-amber-100/15'
              }`}
            >
              <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? t.actions.savedGallery : t.actions.saveGallery}</span>
            </button>
          </div>

          {/* Uploaded Download & Print Files */}
          <div className="pt-3 border-t border-amber-100/12 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#fff7eb]">{t.detail.filesHeading}</h4>
              <span className="text-xs text-amber-100/65 tabular-nums">
                {files.length || post.fileCount}
              </span>
            </div>

            {loadingFiles ? (
              <div className="py-6 flex items-center justify-center text-amber-200">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            ) : files.length === 0 ? (
              <p className="text-xs text-amber-100/65 py-2">{t.detail.noFiles}</p>
            ) : (
              <div className="space-y-3">
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="rounded-2xl bg-black/32 border border-amber-100/14 p-3.5 space-y-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-amber-300 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-sm font-medium text-[#fff7eb] truncate">
                          {file.name}
                        </div>
                        <div className="text-[11px] text-amber-100/60 tabular-nums">
                          {formatBytes(file.size)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <AnimatedDownloadButton
                        file={file}
                        language={language}
                        onDownloadComplete={() => onFileDownloaded?.(post.id, post.authorId)}
                        onOpenFile={(blob, f) => void handleOpenFile(blob, f)}
                      />
                      <AnimatedPrintButton file={file} language={language} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Built-in Quick-Look File Viewer when Open File uses browser preview */}
      {viewerItem && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 bg-black/80 backdrop-blur-md">
          <div className="liquid-glass-panel w-full max-w-[540px] max-h-[82vh] rounded-[24px] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-100/12">
              <div className="min-w-0">
                <div className="text-xs text-amber-200/80">{t.detail.previewTitle}</div>
                <div className="text-sm font-semibold text-[#fff7eb] truncate">
                  {viewerItem.file.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewerItem(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-amber-100/75 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto flex flex-col items-center justify-center gap-3">
              {viewerItem.file.mimeType.startsWith('image/') ? (
                <img
                  src={viewerItem.blobUrl}
                  alt={viewerItem.file.name}
                  className="max-h-[55vh] rounded-xl object-contain"
                />
              ) : (
                <iframe
                  src={viewerItem.blobUrl}
                  title={viewerItem.file.name}
                  className="w-full h-[52vh] rounded-xl bg-white"
                />
              )}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <a
                  href={viewerItem.blobUrl}
                  download={viewerItem.file.name}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#275efe] text-white hover:brightness-110 transition-all"
                >
                  {t.actions.saveToDevice}
                </a>
                <a
                  href={viewerItem.blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-300/20 text-amber-100 hover:bg-amber-300/30 transition-colors"
                >
                  {t.actions.openFile}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
