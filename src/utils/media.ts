import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PostFileItem } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  maxDim = 960,
  quality = 0.78
): Promise<string> {
  const rawUrl = await readFileAsDataUrl(file);
  return compressDataUrlImage(rawUrl, maxDim, quality);
}

export function compressDataUrlImage(
  rawUrl: string,
  maxDim = 960,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      let out = canvas.toDataURL('image/jpeg', quality);
      if (out.length > 195000) {
        out = canvas.toDataURL('image/jpeg', 0.62);
      }
      resolve(out);
    };
    img.onerror = () => reject(new Error('Invalid image'));
    img.src = rawUrl;
  });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  if (parts.length < 2) {
    return new Blob([dataUrl], { type: 'application/octet-stream' });
  }
  const header = parts[0];
  const base64 = parts[1];
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function resolvePostFileBlob(file: PostFileItem): Promise<Blob> {
  if (file.downloadUrl) {
    const res = await fetch(file.downloadUrl);
    if (!res.ok) {
      throw new Error(`Download failed (${res.status})`);
    }
    return await res.blob();
  }
  return dataUrlToBlob(file.dataUrl);
}

export async function renderPdfBlobToPngDataUrls(
  blob: Blob,
  maxPages = 16,
  scale = 1.85
): Promise<string[]> {
  const buffer = await blob.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pageCount = Math.min(pdf.numPages, maxPages);
  const pages: string[] = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    pages.push(canvas.toDataURL('image/png'));
  }

  return pages;
}

export function generateTitleFromFilenames(names: string[]): string {
  if (names.length === 0) return 'Blind Bag & Papier-Squishy';
  const rawBase = names[0]
    .replace(/\.[^/.]+$/, '')
    .replace(/[_\-.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const pretty = rawBase
    ? rawBase
        .split(' ')
        .map((w) => (w.length > 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
        .join(' ')
    : 'Blind Bag Set';

  if (names.length === 1) {
    return pretty.slice(0, 100);
  }
  const extraSuffix = ` (+${names.length - 1})`;
  return `${pretty.slice(0, 100 - extraSuffix.length)}${extraSuffix}`;
}

export function generateFallbackCoverImage(title: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 450;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createLinearGradient(0, 0, 720, 450);
  grad.addColorStop(0, '#3a1a12');
  grad.addColorStop(0.55, '#592818');
  grad.addColorStop(1, '#22100a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 450);

  // Warm decorative card frame
  ctx.strokeStyle = 'rgba(253, 224, 170, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 672, 402);

  // Cute Blind Bag icon card
  ctx.fillStyle = '#fbcfe8';
  ctx.beginPath();
  ctx.roundRect(275, 72, 170, 195, 24);
  ctx.fill();

  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.roundRect(292, 86, 136, 20, 8);
  ctx.fill();

  ctx.fillStyle = '#2d1610';
  ctx.beginPath();
  ctx.arc(335, 165, 8, 0, Math.PI * 2);
  ctx.arc(385, 165, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2d1610';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(360, 176, 14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.fillStyle = '#fff7eb';
  ctx.font = '700 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText((title || 'Blind Bag & Squishy').slice(0, 32), 360, 330);

  ctx.fillStyle = '#fde68a';
  ctx.font = '500 20px sans-serif';
  ctx.fillText('Kaminabend · Download & AirPrint', 360, 372);

  return canvas.toDataURL('image/jpeg', 0.82);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
