import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { FilePlus2, ImagePlus, Loader2, Sparkles, Trash2, UploadCloud, X } from 'lucide-react';
import { publishCreatorPost } from '../firebase';
import { getTranslations } from '../i18n';
import { AppLanguage, CreatorPost, UserProfile } from '../types';
import {
  compressDataUrlImage,
  compressImageFile,
  formatBytes,
  generateFallbackCoverImage,
  generateTitleFromFilenames,
  readFileAsDataUrl,
  renderPdfBlobToPngDataUrls,
} from '../utils/media';

interface UploadPostModalProps {
  open: boolean;
  language: AppLanguage;
  user: User | null;
  profile: UserProfile;
  onClose: () => void;
  onGoToCreatorAuth: () => void;
  onPublished: (post: CreatorPost) => void;
}

interface PendingUploadFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  downloadUrl?: string;
}

const MAX_FILES = 20;
const MAX_IMAGES = 6;
const FIRESTORE_INLINE_LIMIT = 380000;
const MAX_SERVER_FILE_BYTES = 25 * 1024 * 1024; // 25 MB per file

export const UploadPostModal: React.FC<UploadPostModalProps> = ({
  open,
  language,
  user,
  profile,
  onClose,
  onGoToCreatorAuth,
  onPublished,
}) => {
  const t = getTranslations(language);
  const isGerman =
    language === 'de' ||
    (language === 'auto' &&
      typeof navigator !== 'undefined' &&
      navigator.language.toLowerCase().startsWith('de'));

  const [title, setTitle] = useState('');
  const [titleManuallyEdited, setTitleManuallyEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [files, setFiles] = useState<PendingUploadFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const syncAutoTitle = (nextFiles: PendingUploadFile[], pickedNames: string[] = []) => {
    if (titleManuallyEdited) return;
    const names = nextFiles.length > 0 ? nextFiles.map((f) => f.name) : pickedNames;
    if (names.length > 0) {
      setTitle(generateTitleFromFilenames(names));
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    const remainingSlots = MAX_IMAGES - images.length;
    const batch = picked.slice(0, Math.max(0, remainingSlots));
    try {
      const compressed = await Promise.all(batch.map((f) => compressImageFile(f, 960, 0.78)));
      setImages((prev) => [...prev, ...compressed].slice(0, MAX_IMAGES));
      syncAutoTitle(files, picked.map((f) => f.name));
    } catch {
      setError(t.upload.errMissingImage);
    }
  };

  const uploadBinaryToServer = async (file: File): Promise<string> => {
    const res = await fetch('/api/uploads', {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
        'X-Mime-Type': file.type || 'application/octet-stream',
      },
      body: file,
    });
    if (!res.ok) {
      throw new Error(`Upload failed (${res.status})`);
    }
    const payload = (await res.json()) as { downloadUrl: string };
    return payload.downloadUrl;
  };

  const handleFilesPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    if (files.length + picked.length > MAX_FILES) {
      setError(t.upload.errMaxFiles);
    }

    const slots = MAX_FILES - files.length;
    const batch = picked.slice(0, Math.max(0, slots));
    const added: PendingUploadFile[] = [];
    const autoPreviewImages: string[] = [];

    setUploadingFiles(true);
    try {
      for (const file of batch) {
        if (file.size > MAX_SERVER_FILE_BYTES) {
          setError(
            isGerman
              ? `${file.name} ist größer als 25 MB.`
              : `${file.name} exceeds the 25 MB file limit.`
          );
          continue;
        }

        const mime = file.type || 'application/octet-stream';

        // Auto-extract a preview image if none added yet
        if (images.length + autoPreviewImages.length < MAX_IMAGES) {
          try {
            if (mime.startsWith('image/')) {
              const thumb = await compressImageFile(file, 960, 0.78);
              autoPreviewImages.push(thumb);
            } else if (mime === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
              const pages = await renderPdfBlobToPngDataUrls(file, 1, 1.1);
              if (pages[0]) {
                const thumb = await compressDataUrlImage(pages[0], 960, 0.78);
                autoPreviewImages.push(thumb);
              }
            }
          } catch {
            // Non-fatal preview extraction error
          }
        }

        if (file.size <= FIRESTORE_INLINE_LIMIT) {
          const dataUrl = await readFileAsDataUrl(file);
          if (dataUrl.length <= 960000) {
            added.push({
              id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
              name: file.name,
              mimeType: mime,
              size: Math.max(1, file.size),
              dataUrl,
            });
            continue;
          }
        }

        // Larger files (up to 25 MB!) stream directly to /api/uploads
        const downloadUrl = await uploadBinaryToServer(file);
        added.push({
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          mimeType: mime,
          size: Math.max(1, file.size),
          dataUrl: '',
          downloadUrl,
        });
      }

      if (autoPreviewImages.length > 0 && images.length === 0) {
        setImages((prev) => (prev.length === 0 ? autoPreviewImages.slice(0, MAX_IMAGES) : prev));
      }

      if (added.length > 0) {
        const nextFiles = [...files, ...added].slice(0, MAX_FILES);
        setFiles(nextFiles);
        syncAutoTitle(nextFiles);
      }
    } catch {
      setError(
        isGerman
          ? 'Datei konnte nicht hochgeladen werden (max. 25 MB pro Datei).'
          : 'Could not upload file (max 25 MB per file).'
      );
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      onClose();
      onGoToCreatorAuth();
      return;
    }

    if (!user.emailVerified) {
      setError(t.upload.needVerifyNotice);
      return;
    }

    if (files.length === 0) {
      setError(t.upload.errMissingFile);
      return;
    }

    const finalTitle =
      title.trim() || generateTitleFromFilenames(files.map((f) => f.name));

    const finalImages =
      images.length > 0 ? images : [generateFallbackCoverImage(finalTitle)];

    setSubmitting(true);
    try {
      const created = await publishCreatorPost({
        user,
        profile,
        title: finalTitle,
        description: description.trim(),
        images: finalImages,
        files,
      });
      setTitle('');
      setTitleManuallyEdited(false);
      setDescription('');
      setImages([]);
      setFiles([]);
      onPublished(created);
      onClose();
    } catch {
      setError(t.account.authError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-3 sm:px-6 bg-black/65 backdrop-blur-sm">
      <div className="liquid-glass-panel w-full max-w-[540px] max-h-[86vh] rounded-[28px] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-3.5 border-b border-amber-100/12">
          <div className="flex items-center gap-2.5">
            <UploadCloud className="w-5 h-5 text-amber-300" />
            <h2 className="font-display text-2xl font-semibold text-[#fff7eb]">
              {t.upload.modalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.actions.close}
            className="w-9 h-9 rounded-full flex items-center justify-center text-amber-100/75 hover:text-amber-50 hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="cozy-scroll flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {!user?.emailVerified && (
            <div className="rounded-2xl bg-amber-400/12 border border-amber-300/35 p-3 text-xs text-amber-100 flex items-center justify-between gap-3">
              <span>{t.upload.needVerifyNotice}</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToCreatorAuth();
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-300/25 font-semibold shrink-0"
              >
                {t.nav.account}
              </button>
            </div>
          )}

          {/* Downloadable Files FIRST so Title & Preview auto-generate right away */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-amber-100/85">{t.upload.filesLabel}</span>
              <span className="text-amber-100/60 tabular-nums">
                {files.length}/{MAX_FILES} · max 25 MB/Datei
              </span>
            </div>
            <p className="text-[11px] text-amber-100/60">
              {isGerman
                ? 'Unterstützt bis zu 20 Dateien à 25 MB (PDF, PNG, Bastel-Sets, etc.). Titel & Vorschaubild werden automatisch aus der Datei erstellt.'
                : 'Supports up to 20 files up to 25 MB each. Title & preview image auto-generate from your files.'}
            </p>

            {files.length > 0 && (
              <div className="space-y-1.5 max-h-44 overflow-y-auto cozy-scroll pr-1">
                {files.map((f, idx) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/35 border border-amber-100/12 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-[#fff7eb]">
                        {idx + 1}. {f.name}
                      </div>
                      <div className="text-[10px] text-amber-100/60 tabular-nums">
                        {formatBytes(f.size)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = files.filter((item) => item.id !== f.id);
                        setFiles(next);
                        if (!titleManuallyEdited) {
                          setTitle(next.length > 0 ? generateTitleFromFilenames(next.map((x) => x.name)) : '');
                        }
                      }}
                      className="p-1.5 rounded-lg text-red-300/80 hover:text-red-200 hover:bg-red-500/15"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {files.length < MAX_FILES && (
              <label className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-300/12 hover:bg-amber-300/20 border border-dashed border-amber-200/45 text-xs font-semibold text-amber-100 cursor-pointer transition-colors">
                {uploadingFiles ? (
                  <Loader2 className="w-4 h-4 text-amber-300 animate-spin" />
                ) : (
                  <FilePlus2 className="w-4 h-4 text-amber-300" />
                )}
                <span>
                  {uploadingFiles
                    ? isGerman
                      ? 'Dateien werden geladen…'
                      : 'Processing files…'
                    : t.upload.addFiles}
                </span>
                <input
                  type="file"
                  multiple
                  disabled={uploadingFiles}
                  onChange={handleFilesPick}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Auto-generated Title (editable) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-medium text-amber-100/85">
                {t.upload.postTitleLabel}
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-amber-200/75">
                <Sparkles className="w-3 h-3" />
                {isGerman ? 'Automatisch aus Datei' : 'Auto from file'}
              </span>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setTitleManuallyEdited(e.target.value.trim().length > 0);
              }}
              maxLength={100}
              placeholder={t.upload.postTitlePlaceholder}
              className="w-full h-11 px-3.5 rounded-xl bg-black/35 border border-amber-100/18 text-sm text-[#fff7eb] placeholder:text-amber-100/40 focus:outline-none focus:border-amber-300/60"
            />
          </div>

          {/* Optional Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-amber-100/85">
              {t.upload.postDescLabel}{' '}
              <span className="text-amber-100/50">
                ({isGerman ? 'optional — muss nicht ausgefüllt werden' : 'optional'})
              </span>
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              placeholder={t.upload.postDescPlaceholder}
              className="w-full p-3 rounded-xl bg-black/35 border border-amber-100/18 text-sm text-[#fff7eb] placeholder:text-amber-100/40 focus:outline-none focus:border-amber-300/60 resize-none"
            />
          </div>

          {/* Optional Custom Preview Images (auto-generated from PDF/images if left empty) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-amber-100/85">
                {isGerman ? 'Vorschaubilder (optional)' : 'Preview Images (optional)'}
              </span>
              <span className="text-amber-100/60 tabular-nums">
                {images.length}/{MAX_IMAGES}
              </span>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {images.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-[4/3] rounded-xl overflow-hidden border border-amber-100/15 bg-black/40"
                  >
                    <img
                      src={src}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600/80 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {images.length < MAX_IMAGES && (
              <label className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-white/8 hover:bg-white/14 border border-dashed border-amber-200/30 text-xs font-medium text-amber-100 cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4 text-amber-300" />
                <span>{t.upload.addImages}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImagePick}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {error && <div className="text-xs text-red-300 leading-relaxed">{error}</div>}

          <button
            type="submit"
            disabled={submitting || uploadingFiles}
            className="w-full py-3 px-4 rounded-xl text-xs font-semibold text-[#1a0f0a] bg-gradient-to-r from-amber-200 via-amber-100 to-amber-300 hover:brightness-105 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? t.upload.publishing : t.upload.publishButton}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
