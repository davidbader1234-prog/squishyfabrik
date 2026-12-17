import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = 3000;

const STATS_FILE = path.join(os.tmpdir(), 'kaminabend-site-stats.json');
const DOWNLOAD_STATS_FILE = path.join(os.tmpdir(), 'kaminabend-download-stats.json');
const UPLOADS_DIR = path.join(os.tmpdir(), 'kaminabend-uploads');
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const ACTIVE_TTL_MS = 8000;

try {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
} catch {
  // Ignore if temp dir already exists
}

interface PresenceEntry {
  lastSeen: number;
}

const activeSessions = new Map<string, PresenceEntry>();
const countedVisitSessions = new Set<string>();

function loadTotalVisits(): number {
  try {
    if (fs.existsSync(STATS_FILE)) {
      const raw = fs.readFileSync(STATS_FILE, 'utf8');
      const parsed = JSON.parse(raw) as { totalVisits?: number };
      if (typeof parsed.totalVisits === 'number' && parsed.totalVisits >= 0) {
        return Math.floor(parsed.totalVisits);
      }
    }
  } catch {
    // Fallback cleanly in memory
  }
  return 0;
}

let totalVisits = loadTotalVisits();

function persistTotalVisits() {
  try {
    fs.writeFileSync(STATS_FILE, JSON.stringify({ totalVisits }), 'utf8');
  } catch {
    // Ignore read-only filesystem edge cases
  }
}

function loadGuestDownloads(): Record<string, number> {
  try {
    if (fs.existsSync(DOWNLOAD_STATS_FILE)) {
      const raw = fs.readFileSync(DOWNLOAD_STATS_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Record<string, number>;
      if (parsed && typeof parsed === 'object') {
        const clean: Record<string, number> = {};
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'number' && v >= 0) {
            clean[k] = Math.floor(v);
          }
        }
        return clean;
      }
    }
  } catch {
    // Ignore corrupt file
  }
  return {};
}

const guestDownloadsByAuthor: Record<string, number> = loadGuestDownloads();

function persistGuestDownloads() {
  try {
    fs.writeFileSync(DOWNLOAD_STATS_FILE, JSON.stringify(guestDownloadsByAuthor), 'utf8');
  } catch {
    // Ignore write failure
  }
}

function sanitizeSessionId(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) : '';
}

function extractBodyObject(body: unknown): Record<string, unknown> {
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (body && typeof body === 'object') {
    return body as Record<string, unknown>;
  }
  return {};
}

function pruneAndGetSnapshot() {
  const now = Date.now();
  for (const [id, entry] of activeSessions.entries()) {
    if (now - entry.lastSeen > ACTIVE_TTL_MS) {
      activeSessions.delete(id);
    }
  }
  return {
    onlineCount: activeSessions.size,
    totalVisits,
    serverTime: now,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));
  app.use(express.text({ type: 'text/plain', limit: '64kb' }));

  app.post('/api/presence/heartbeat', (req, res) => {
    const payload = extractBodyObject(req.body);
    const sessionId = sanitizeSessionId(payload.sessionId);
    const isNewVisit = Boolean(payload.isNewVisit);

    if (sessionId) {
      activeSessions.set(sessionId, { lastSeen: Date.now() });
      if (isNewVisit && !countedVisitSessions.has(sessionId)) {
        countedVisitSessions.add(sessionId);
        totalVisits += 1;
        persistTotalVisits();
      }
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json(pruneAndGetSnapshot());
  });

  app.post('/api/presence/leave', (req, res) => {
    const payload = extractBodyObject(req.body);
    const sessionId = sanitizeSessionId(payload.sessionId);
    if (sessionId) {
      activeSessions.delete(sessionId);
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(pruneAndGetSnapshot());
  });

  app.get('/api/presence/stats', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(pruneAndGetSnapshot());
  });

  app.get('/api/presence/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const sendSnapshot = () => {
      res.write(`data: ${JSON.stringify(pruneAndGetSnapshot())}\n\n`);
    };

    sendSnapshot();
    const timer = setInterval(sendSnapshot, 1000);

    req.on('close', () => {
      clearInterval(timer);
    });
  });

  app.post('/api/downloads/track', (req, res) => {
    const payload = extractBodyObject(req.body);
    const authorId = sanitizeSessionId(payload.authorId);
    if (!authorId) {
      res.status(400).json({ error: 'Invalid authorId' });
      return;
    }
    guestDownloadsByAuthor[authorId] = (guestDownloadsByAuthor[authorId] || 0) + 1;
    persistGuestDownloads();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ guestDownloads: guestDownloadsByAuthor[authorId] });
  });

  app.get('/api/downloads/creator/:authorId', (req, res) => {
    const authorId = sanitizeSessionId(req.params.authorId);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ guestDownloads: authorId ? guestDownloadsByAuthor[authorId] || 0 : 0 });
  });

  // Binary file upload endpoint supporting up to 25 MB per file
  app.post(
    '/api/uploads',
    express.raw({ type: '*/*', limit: '26mb' }),
    (req, res) => {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty upload body' });
        return;
      }
      if (req.body.length > MAX_UPLOAD_BYTES) {
        res.status(413).json({ error: 'File exceeds 25 MB limit' });
        return;
      }

      let rawName = 'datei';
      try {
        const headerName = req.header('x-file-name');
        if (headerName) rawName = decodeURIComponent(headerName);
      } catch {
        rawName = 'datei';
      }
      const safeName = path.basename(rawName).replace(/[\r\n"]/g, '').slice(0, 140) || 'datei';
      const safeMime =
        (req.header('x-mime-type') || 'application/octet-stream')
          .replace(/[\r\n;]/g, '')
          .slice(0, 100) || 'application/octet-stream';

      const fileId = `up_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
      const binPath = path.join(UPLOADS_DIR, fileId);
      const metaPath = path.join(UPLOADS_DIR, `${fileId}.json`);

      try {
        fs.writeFileSync(binPath, req.body);
        fs.writeFileSync(
          metaPath,
          JSON.stringify({ name: safeName, mimeType: safeMime, size: req.body.length }),
          'utf8'
        );
        res.status(201).json({
          fileId,
          downloadUrl: `/api/uploads/${fileId}`,
          name: safeName,
          mimeType: safeMime,
          size: req.body.length,
        });
      } catch {
        res.status(500).json({ error: 'Failed to store uploaded file' });
      }
    }
  );

  app.get('/api/uploads/:fileId', (req, res) => {
    const fileId = req.params.fileId || '';
    if (!/^[a-zA-Z0-9_-]{6,80}$/.test(fileId)) {
      res.status(400).json({ error: 'Invalid file id' });
      return;
    }
    const binPath = path.join(UPLOADS_DIR, fileId);
    const metaPath = path.join(UPLOADS_DIR, `${fileId}.json`);
    if (!fs.existsSync(binPath)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    let meta = { name: fileId, mimeType: 'application/octet-stream', size: 0 };
    try {
      if (fs.existsSync(metaPath)) {
        meta = { ...meta, ...JSON.parse(fs.readFileSync(metaPath, 'utf8')) };
      }
    } catch {
      // Fallback safely
    }
    res.setHeader('Content-Type', meta.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename*=UTF-8''${encodeURIComponent(meta.name || fileId)}`
    );
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(binPath);
  });

  if (!isProduction) {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
