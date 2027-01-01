import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import express, { type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const RATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const RATE_MAX_ATTEMPTS = 8;

const SESSION_SECRET =
  (process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.trim()) ||
  crypto.randomBytes(32).toString('hex');

interface ClaimedAdminRecord {
  username: string;
  salt: string;
  hash: string;
}

// One-time in-memory claim (used only if ADMIN_USERNAME / ADMIN_PASSWORD env vars are not set).
// Configured environment variables always take precedence over this fallback.
let claimedAdmin: ClaimedAdminRecord | null = null;
const revokedTokens = new Set<string>();
const attemptsByIp = new Map<string, { count: number; resetAt: number }>();

function getEnvCredentials(): { username: string; password: string } | null {
  const username = (process.env.ADMIN_USERNAME || 'Admin').trim();
  const password = process.env.ADMIN_PASSWORD || 'admin12';
  if (!username || !password) return null;
  return { username, password };
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqualText(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Digest(a), sha256Digest(b));
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyPasswordHash(password: string, saltHex: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashPassword(password, saltHex), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function signToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      exp: Date.now() + SESSION_TTL_MS,
      jti: crypto.randomBytes(12).toString('hex'),
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { sub: string; exp: number } | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: unknown;
      exp?: unknown;
    };
    if (typeof decoded.sub !== 'string' || typeof decoded.exp !== 'number') return null;
    if (Date.now() > decoded.exp) return null;
    return { sub: decoded.sub, exp: decoded.exp };
  } catch {
    return null;
  }
}

function extractBearer(req: Request): string {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = attemptsByIp.get(ip);
  if (!entry || now > entry.resetAt) {
    attemptsByIp.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

function clearRateLimit(ip: string): void {
  attemptsByIp.delete(ip);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envCreds = getEnvCredentials();
    res.json({
      configured: Boolean(envCreds),
      claimed: Boolean(claimedAdmin),
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }

    if (getEnvCredentials() || claimedAdmin) {
      res.status(409).json({ error: 'Admin login is already configured.' });
      return;
    }

    const body = (req.body || {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (username.length < 3 || username.length > 48) {
      res.status(400).json({ error: 'Username must be between 3 and 48 characters.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    claimedAdmin = { username, salt, hash };
    clearRateLimit(ip);

    const token = signToken(username);
    res.status(201).json({ ok: true, token, username });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many failed attempts. Please wait a few minutes.' });
      return;
    }

    const body = (req.body || {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Enter both username and password.' });
      return;
    }

    const envCreds = getEnvCredentials();
    let valid = false;
    let resolvedUser = '';

    if (envCreds) {
      const userOk = safeEqualText(username, envCreds.username);
      const passOk = safeEqualText(password, envCreds.password);
      valid = userOk && passOk;
      resolvedUser = envCreds.username;
    } else if (claimedAdmin) {
      const userOk = safeEqualText(username, claimedAdmin.username);
      const passOk = verifyPasswordHash(password, claimedAdmin.salt, claimedAdmin.hash);
      valid = userOk && passOk;
      resolvedUser = claimedAdmin.username;
    } else {
      res.status(409).json({
        error: 'Admin login has not been set up yet.',
        needsSetup: true,
      });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    clearRateLimit(ip);
    const token = signToken(resolvedUser);
    res.json({ ok: true, token, username: resolvedUser });
  });

  app.get('/api/admin/verify', (req: Request, res: Response) => {
    const token = extractBearer(req);
    const payload = verifyToken(token);
    if (!payload) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true, username: payload.sub });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearer(req);
    if (token) revokedTokens.add(token);
    res.json({ ok: true });
  });

  // Catch unknown /api routes with JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });

    // Keep all real Vite client helpers (updateStyle, removeStyle, createHotContext)
    // while disabling the unused HMR WebSocket connect call in preview environments.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const code = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in middleware preview */'
        );
        res.type('application/javascript').send(code);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
