import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import express from 'express';

interface DrivePackDef {
  fileId: string;
  filename: string;
}

const DRIVE_PACKS: Record<string, DrivePackDef> = {
  oyun: { fileId: '1NcGSR5lmg-btg-KAD8cS7LV39JpE4JgQ', filename: 'Oyun.zip' },
  polis: { fileId: '1b0TsGvAcCCc79LPo2OkQA5azbr7B9QiC', filename: 'POLIS+ARABASI.zip' },
  girl: { fileId: '15j87EA1fBb5ihCI8iojg_i39iB3Xzo8a', filename: 'pulse_rider_bundle_girl_free_fire.zip' },
  puma: { fileId: '1WpZPcdn8UHRtOPRf7tJXSegQKhELo2rM', filename: 'puma_speedster_bundle_free_fire.zip' },
  edge: { fileId: '1NIO3pMbcQCIz7LZfE0CHGyV9IBsJlu-F', filename: 'edge-rider-bundle-free-fire.zip' },
};

const CACHE_DIR = '/tmp/hatay-drive-cache';
const PORT = Number(process.env.PORT || 3000);
const IS_DEV = process.argv.includes('--dev') || process.env.NODE_ENV === 'development';

function ensureCacheDir() {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  } catch {
    // Ignore cache directory failures
  }
}

function isValidZipHeader(filePath: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(4);
    const bytes = fs.readSync(fd, buf, 0, 4, 0);
    fs.closeSync(fd);
    return bytes >= 2 && buf[0] === 0x50 && buf[1] === 0x4b;
  } catch {
    return false;
  }
}

async function fetchDriveZipResponse(fileId: string): Promise<globalThis.Response> {
  const userContentUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`;
  const primary = await fetch(userContentUrl, {
    redirect: 'follow',
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HatayAssetProxy/1.0)' },
  });

  const ctype = (primary.headers.get('content-type') || '').toLowerCase();
  if (primary.ok && !ctype.includes('text/html')) {
    return primary;
  }

  // Fallback for Drive virus-scan interstitial HTML
  const ucUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
  const initial = await fetch(ucUrl, {
    redirect: 'follow',
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HatayAssetProxy/1.0)' },
  });
  const initType = (initial.headers.get('content-type') || '').toLowerCase();
  if (initial.ok && !initType.includes('text/html')) {
    return initial;
  }

  const html = await initial.text();
  const cookies = initial.headers.get('set-cookie') || '';
  const confirmMatch = html.match(/name="confirm"\s+value="([^"]+)"/) || html.match(/confirm=([0-9A-Za-z_-]+)/);
  const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/);
  const confirm = confirmMatch ? confirmMatch[1] : 't';
  const uuidPart = uuidMatch ? `&uuid=${encodeURIComponent(uuidMatch[1])}` : '';
  const confirmedUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=${encodeURIComponent(confirm)}${uuidPart}`;

  const confirmed = await fetch(confirmedUrl, {
    redirect: 'follow',
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; HatayAssetProxy/1.0)',
      ...(cookies ? { Cookie: cookies } : {}),
    },
  });
  return confirmed;
}

const inFlightDownloads = new Map<string, Promise<string | null>>();

async function downloadToCacheIfPossible(pack: DrivePackDef): Promise<string | null> {
  ensureCacheDir();
  const finalPath = path.resolve(CACHE_DIR, `${pack.fileId}.zip`);
  if (!finalPath.startsWith(CACHE_DIR + path.sep)) return null;

  if (fs.existsSync(finalPath) && isValidZipHeader(finalPath)) {
    return finalPath;
  }

  const existing = inFlightDownloads.get(pack.fileId);
  if (existing) return existing;

  const job = (async () => {
    const tmpPath = path.resolve(CACHE_DIR, `${pack.fileId}.${Date.now()}.tmp`);
    try {
      const upstream = await fetchDriveZipResponse(pack.fileId);
      if (!upstream.ok || !upstream.body) {
        return null;
      }
      const ws = fs.createWriteStream(tmpPath);
      const nodeReadable = Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]);
      await pipeline(nodeReadable, ws);

      if (isValidZipHeader(tmpPath)) {
        fs.renameSync(tmpPath, finalPath);
        return finalPath;
      }
      fs.rmSync(tmpPath, { force: true });
      return null;
    } catch {
      fs.rmSync(tmpPath, { force: true });
      return null;
    } finally {
      inFlightDownloads.delete(pack.fileId);
    }
  })();

  inFlightDownloads.set(pack.fileId, job);
  return job;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/drive-pack/:packId', async (req, res) => {
    const packId = String(req.params.packId || '');
    if (!Object.prototype.hasOwnProperty.call(DRIVE_PACKS, packId)) {
      res.status(404).json({ error: 'Unknown asset pack' });
      return;
    }
    const pack = DRIVE_PACKS[packId];
    const cachedPath = path.resolve(CACHE_DIR, `${pack.fileId}.zip`);

    if (fs.existsSync(cachedPath) && isValidZipHeader(cachedPath)) {
      const stat = fs.statSync(cachedPath);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Length', String(stat.size));
      res.setHeader('Content-Disposition', `inline; filename="${pack.filename}"`);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      const readStream = fs.createReadStream(cachedPath);
      readStream.on('error', () => {
        if (!res.headersSent) {
          res.status(500).json({ error: 'Cached asset read error' });
        } else if (!res.writableEnded) {
          res.end();
        }
      });
      res.on('close', () => {
        if (!res.writableFinished) {
          readStream.destroy();
        }
      });
      readStream.pipe(res);
      return;
    }

    // Stream directly to client if not cached yet while simultaneously caching on disk
    let cleanupTmp: (() => void) | null = null;
    try {
      const upstream = await fetchDriveZipResponse(pack.fileId);
      if (!upstream.ok || !upstream.body) {
        res.status(502).json({ error: 'Upstream download failed' });
        return;
      }
      const ctype = (upstream.headers.get('content-type') || '').toLowerCase();
      if (ctype.includes('text/html')) {
        res.status(502).json({ error: 'Drive returned HTML confirmation instead of ZIP' });
        return;
      }

      const contentLen = upstream.headers.get('content-length');
      res.setHeader('Content-Type', 'application/zip');
      if (contentLen) res.setHeader('Content-Length', contentLen);
      res.setHeader('Content-Disposition', `inline; filename="${pack.filename}"`);
      res.setHeader('Cache-Control', 'public, max-age=86400');

      ensureCacheDir();
      const tmpPath = path.resolve(CACHE_DIR, `${pack.fileId}.${Date.now()}.tmp`);
      let fileStream: fs.WriteStream | null = null;
      let clientClosed = false;
      let drainResolver: (() => void) | null = null;

      cleanupTmp = () => {
        const fsRef = fileStream;
        fileStream = null;
        if (fsRef && !fsRef.destroyed) {
          fsRef.destroy();
        }
        try {
          fs.rmSync(tmpPath, { force: true });
        } catch {
          // ignore
        }
      };

      try {
        fileStream = fs.createWriteStream(tmpPath);
        fileStream.on('error', () => {
          cleanupTmp?.();
        });
      } catch {
        fileStream = null;
      }

      const reader = upstream.body.getReader();
      let firstChunkChecked = false;
      let validZip = true;

      res.on('close', () => {
        if (!res.writableFinished) {
          clientClosed = true;
          drainResolver?.();
          drainResolver = null;
          reader.cancel().catch(() => undefined);
          cleanupTmp?.();
        }
      });

      while (!clientClosed) {
        const { done, value } = await reader.read();
        if (done || clientClosed) break;
        if (!value || value.length === 0) continue;

        if (!firstChunkChecked) {
          firstChunkChecked = true;
          if (value.length < 2 || value[0] !== 0x50 || value[1] !== 0x4b) {
            validZip = false;
            cleanupTmp();
            if (!res.headersSent) {
              res.status(502).json({ error: 'Invalid ZIP stream header' });
            } else if (!res.writableEnded) {
              res.end();
            }
            return;
          }
        }

        const chunkBuf = Buffer.from(value);

        if (fileStream && !fileStream.destroyed && fileStream.writable && !fileStream.writableEnded) {
          fileStream.write(chunkBuf);
        }

        if (clientClosed || res.destroyed || res.writableEnded) {
          break;
        }

        const ok = res.write(chunkBuf);
        if (!ok && !clientClosed) {
          await new Promise<void>((resolve) => {
            drainResolver = resolve;
            res.once('drain', () => {
              if (drainResolver === resolve) drainResolver = null;
              resolve();
            });
          });
        }
      }

      if (clientClosed) {
        cleanupTmp();
        return;
      }

      if (!res.writableEnded) {
        res.end();
      }
      if (fileStream && !fileStream.destroyed && !fileStream.writableEnded && validZip) {
        const finishedStream = fileStream;
        fileStream = null;
        finishedStream.end(() => {
          try {
            if (isValidZipHeader(tmpPath) && !fs.existsSync(cachedPath)) {
              fs.renameSync(tmpPath, cachedPath);
            } else {
              fs.rmSync(tmpPath, { force: true });
            }
          } catch {
            fs.rmSync(tmpPath, { force: true });
          }
        });
      } else {
        cleanupTmp();
      }
    } catch (err) {
      cleanupTmp?.();
      if (!res.headersSent) {
        res.status(502).json({ error: err instanceof Error ? err.message : 'Proxy error' });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Warm cache quietly in background after startup if requested? No, on-demand keeps boot instant.
  void downloadToCacheIfPossible;

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');

  if (IS_DEV || !fs.existsSync(distIndex)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(distIndex);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Hatay Server] Listening on http://0.0.0.0:${PORT} (${IS_DEV ? 'dev' : 'prod'})`);
  });
}

startServer().catch((err) => {
  console.error('[Hatay Server] Failed to start:', err);
  process.exit(1);
});
