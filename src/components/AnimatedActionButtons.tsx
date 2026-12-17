import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { getTranslations } from '../i18n';
import { AppLanguage, PostFileItem } from '../types';
import {
  renderPdfBlobToPngDataUrls,
  resolvePostFileBlob,
} from '../utils/media';

interface AnimatedDownloadButtonProps {
  file: PostFileItem;
  language: AppLanguage;
  onDownloadComplete?: (file: PostFileItem) => void;
  onOpenFile: (blob: Blob, file: PostFileItem) => void;
}

function getPoint(
  point: [number, number],
  i: number,
  a: [number, number][],
  smoothing: number
) {
  const cp = (
    current: [number, number],
    previous: [number, number] | undefined,
    next: [number, number] | undefined,
    reverse: boolean
  ): [number, number] => {
    const p = previous || current;
    const n = next || current;
    const length = Math.hypot(n[0] - p[0], n[1] - p[1]);
    const angle = Math.atan2(n[1] - p[1], n[0] - p[0]) + (reverse ? Math.PI : 0);
    const len = length * smoothing;
    return [current[0] + Math.cos(angle) * len, current[1] + Math.sin(angle) * len];
  };

  const cps = cp(a[i - 1], a[i - 2], point, false);
  const cpe = cp(point, a[i - 1], a[i + 1], true);
  return `C ${cps[0].toFixed(2)},${cps[1].toFixed(2)} ${cpe[0].toFixed(2)},${cpe[1].toFixed(
    2
  )} ${point[0].toFixed(2)},${point[1].toFixed(2)}`;
}

function buildArrowPath(y: number, smoothing: number): string {
  const points: [number, number][] = [
    [4, 12],
    [12, y],
    [20, 12],
  ];
  return points.reduce(
    (acc, point, i, a) =>
      i === 0 ? `M ${point[0]},${point[1]}` : `${acc} ${getPoint(point, i, a, smoothing)}`,
    ''
  );
}

const CHECKMARK_PATH = 'M 3.5,13.5 L 8.5,18.5 L 20.5,6.5';

export const AnimatedDownloadButton: React.FC<AnimatedDownloadButtonProps> = ({
  file,
  language,
  onDownloadComplete,
  onOpenFile,
}) => {
  const t = getTranslations(language);
  const [status, setStatus] = useState<'idle' | 'downloading' | 'done'>('idle');
  const [pathD, setPathD] = useState<string>(() => buildArrowPath(20, 0));
  const downloadedBlobRef = useRef<Blob | null>(null);
  const countedRef = useRef(false);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Step 2: Only when user taps again after animation finished, open the file window
    if (status === 'done' && downloadedBlobRef.current) {
      onOpenFile(downloadedBlobRef.current, file);
      return;
    }

    if (status === 'downloading') return;
    setStatus('downloading');

    const animStart = performance.now();
    const animTotalMs = 1350;
    const animateArrow = (now: number) => {
      const elapsed = now - animStart;
      const p = Math.min(1, elapsed / animTotalMs);
      const smoothing = p < 0.25 ? (p / 0.25) * 0.32 : 0.32 * (1 - (p - 0.25) / 0.75);
      const y = 20 - 8 * Math.sin(Math.min(1, p * 1.4) * (Math.PI / 2));
      setPathD(buildArrowPath(y, Math.max(0, smoothing)));
      if (p < 1) {
        rafRef.current = requestAnimationFrame(animateArrow);
      }
    };
    rafRef.current = requestAnimationFrame(animateArrow);

    try {
      // Fetch/prepare file bytes quietly while animation runs — do NOT open file window yet
      const [blob] = await Promise.all([
        resolvePostFileBlob(file),
        new Promise((resolve) => window.setTimeout(resolve, animTotalMs + 80)),
      ]);
      if (blob.size <= 0) {
        throw new Error('Empty file');
      }

      downloadedBlobRef.current = blob;
      setPathD(CHECKMARK_PATH);
      setStatus('done');

      if (!countedRef.current) {
        countedRef.current = true;
        onDownloadComplete?.(file);
      }
    } catch {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setPathD(buildArrowPath(20, 0));
      setStatus('idle');
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`dl-btn ${
        status === 'downloading' ? 'is-downloading' : status === 'done' ? 'is-done' : ''
      }`}
      aria-label={
        status === 'done'
          ? `${t.actions.openFile}: ${file.name}`
          : `${t.actions.download}: ${file.name}`
      }
    >
      <ul>
        <li>{t.actions.download}</li>
        <li>{t.actions.downloading}</li>
        <li>{t.actions.openFile}</li>
      </ul>
      <div className="dl-icon-box">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={pathD} />
        </svg>
      </div>
    </button>
  );
};

function getOrCreatePrintRoot(): HTMLElement {
  let root = document.getElementById('kaminabend-print-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'kaminabend-print-root';
    root.setAttribute('aria-hidden', 'true');
    document.body.appendChild(root);
  }
  return root;
}

function buildStandalonePrintHtml(
  title: string,
  pages: string[],
  textBody: string | null
): string {
  const safeTitle = title.replace(/[<>&"]/g, '');
  let bodyMarkup = '';
  if (pages.length > 0) {
    bodyMarkup = pages
      .map(
        (src) =>
          `<div class="page"><img src="${src}" alt="${safeTitle}" /></div>`
      )
      .join('');
  } else if (textBody !== null) {
    const escaped = textBody
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    bodyMarkup = `<pre>${escaped}</pre>`;
  }

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle}</title>
<style>
  body { margin: 0; padding: 16px; background: #fff; color: #111; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
  .toolbar { display: flex; justify-content: center; margin-bottom: 16px; }
  .btn { padding: 10px 20px; border-radius: 10px; border: 0; background: #275efe; color: #fff; font-size: 15px; font-weight: 600; cursor: pointer; }
  .page { display: flex; justify-content: center; margin-bottom: 16px; page-break-after: always; }
  img { max-width: 100%; max-height: 95vh; object-fit: contain; }
  pre { white-space: pre-wrap; word-break: break-word; font-size: 14px; line-height: 1.5; }
  @media print { .toolbar { display: none; } body { padding: 0; } .page { margin: 0; } }
</style>
</head>
<body>
  <div class="toolbar"><button class="btn" onclick="window.print()">AirPrint / Drucken</button></div>
  ${bodyMarkup}
  <script>window.addEventListener('load', function(){ setTimeout(function(){ try { window.print(); } catch(e){} }, 180); });</script>
</body>
</html>`;
}

interface AnimatedPrintButtonProps {
  file: PostFileItem;
  language: AppLanguage;
}

export const AnimatedPrintButton: React.FC<AnimatedPrintButtonProps> = ({ file, language }) => {
  const t = getTranslations(language);
  const [printing, setPrinting] = useState(false);
  const [prepared, setPrepared] = useState<{
    ready: boolean;
    imageUrls: string[];
    textBody: string | null;
    standaloneUrl: string | null;
  }>({
    ready: false,
    imageUrls: [],
    textBody: null,
    standaloneUrl: null,
  });
  const [showSafariTabLink, setShowSafariTabLink] = useState(false);

  // Pre-prepare printable pages/text in the background so onClick can call window.print() SYNCHRONOUSLY
  // (critical for iOS / iPadOS AirPrint user-gesture requirement!)
  useEffect(() => {
    let active = true;
    let createdBlobUrl: string | null = null;
    let createdStandaloneUrl: string | null = null;

    const prepare = async () => {
      try {
        const lowerName = file.name.toLowerCase();
        const isImage =
          file.mimeType.startsWith('image/') ||
          /\.(png|jpe?g|webp|gif|svg)$/i.test(lowerName);
        const isPdf =
          file.mimeType === 'application/pdf' || lowerName.endsWith('.pdf');
        const isText =
          file.mimeType.startsWith('text/') ||
          /\.(txt|md|json|csv)$/i.test(lowerName);

        let imageUrls: string[] = [];
        let textBody: string | null = null;

        if (isImage) {
          if (file.dataUrl) {
            imageUrls = [file.dataUrl];
          } else {
            const blob = await resolvePostFileBlob(file);
            createdBlobUrl = URL.createObjectURL(blob);
            imageUrls = [createdBlobUrl];
          }
          // Pre-decode image in memory so it prints immediately
          await Promise.all(
            imageUrls.map(
              (src) =>
                new Promise<void>((res) => {
                  const im = new Image();
                  im.onload = () => res();
                  im.onerror = () => res();
                  im.src = src;
                })
            )
          );
        } else if (isPdf) {
          const blob = await resolvePostFileBlob(file);
          imageUrls = await renderPdfBlobToPngDataUrls(blob, 16, 1.8);
          createdBlobUrl = URL.createObjectURL(blob);
        } else if (isText) {
          const blob = await resolvePostFileBlob(file);
          textBody = await blob.text();
        } else {
          const blob = await resolvePostFileBlob(file);
          createdBlobUrl = URL.createObjectURL(blob);
        }

        if (!active) return;

        if (imageUrls.length > 0 || textBody !== null) {
          const html = buildStandalonePrintHtml(file.name, imageUrls, textBody);
          createdStandaloneUrl = URL.createObjectURL(
            new Blob([html], { type: 'text/html;charset=utf-8' })
          );
        } else if (createdBlobUrl) {
          createdStandaloneUrl = createdBlobUrl;
        }

        setPrepared({
          ready: true,
          imageUrls,
          textBody,
          standaloneUrl: createdStandaloneUrl,
        });
      } catch {
        if (active) {
          setPrepared({
            ready: true,
            imageUrls: [],
            textBody: null,
            standaloneUrl: file.downloadUrl || null,
          });
        }
      }
    };

    void prepare();

    return () => {
      active = false;
      if (createdBlobUrl) URL.revokeObjectURL(createdBlobUrl);
      if (createdStandaloneUrl && createdStandaloneUrl !== createdBlobUrl) {
        URL.revokeObjectURL(createdStandaloneUrl);
      }
    };
  }, [file]);

  const handlePrint = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (printing) return;

    setPrinting(true);

    const root = getOrCreatePrintRoot();
    root.replaceChildren();

    if (prepared.imageUrls.length > 0) {
      for (const src of prepared.imageUrls) {
        const img = document.createElement('img');
        img.src = src;
        img.alt = file.name;
        root.appendChild(img);
      }
    } else if (prepared.textBody !== null) {
      const pre = document.createElement('pre');
      pre.textContent = prepared.textBody;
      root.appendChild(pre);
    } else {
      const note = document.createElement('p');
      note.textContent = file.name;
      root.appendChild(note);
    }

    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    const t0 = performance.now();
    try {
      // Synchronous call preserves Safari/iOS AirPrint user-gesture token
      window.print();
    } catch {
      setShowSafariTabLink(true);
    }
    const elapsed = performance.now() - t0;

    // Sandboxed preview iframes often ignore window.print() instantaneously (< 40ms)
    if (inIframe && elapsed < 40) {
      setShowSafariTabLink(true);
    }

    window.setTimeout(() => {
      setPrinting(false);
    }, 900);
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handlePrint}
        disabled={!prepared.ready}
        className={`print-btn ${printing ? 'is-printing' : ''} disabled:opacity-60`}
        aria-label={`${t.actions.print}: ${file.name}`}
      >
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 shrink-0 overflow-visible"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9V3h12v6" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect
            x="6"
            y="14"
            width="12"
            height="7"
            rx="1"
            className="printer-sheet"
            fill="rgba(253, 230, 138, 0.2)"
          />
        </svg>
        <span className="whitespace-nowrap">
          {!prepared.ready
            ? language === 'de'
              ? 'Bereitet vor…'
              : 'Preparing…'
            : printing
            ? t.actions.printing
            : t.actions.print}
        </span>
      </button>

      {showSafariTabLink && prepared.standaloneUrl && (
        <a
          href={prepared.standaloneUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 h-[46px] px-3.5 rounded-[10px] bg-amber-300/20 border border-amber-300/45 text-xs font-semibold text-amber-100 hover:bg-amber-300/30 transition-colors whitespace-nowrap"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{language === 'de' ? 'AirPrint öffnen' : 'Open AirPrint'}</span>
        </a>
      )}
    </div>
  );
};
