import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

// Server-side fallback credentials requested by the site owner.
// Prefer setting ADMIN_USERNAME, ADMIN_PASSWORD and ADMIN_SESSION_SECRET in Vercel
// Environment Variables so credentials are not stored in source control.
const DEFAULT_USERNAME = 'Admin';
const DEFAULT_PASSWORD = 'admin12';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || 'isp1-admin-session-secret-change-this-in-vercel';
const attempts = new Map<string, { count: number; resetAt: number }>();

interface VercelRequest {
  method?: string;
  query: Record<string, string | string[] | undefined>;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
}
interface VercelResponse {
  status(code: number): VercelResponse;
  json(value: unknown): void;
  setHeader(name: string, value: string): void;
  end(): void;
}

function safeEqual(a: string, b: string): boolean {
  const aa = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
function credentials() {
  return {
    username: (process.env.ADMIN_USERNAME || DEFAULT_USERNAME).trim(),
    password: process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD,
  };
}
function makeToken(username: string): string {
  const payload = Buffer.from(JSON.stringify({ sub: username, exp: Date.now() + SESSION_TTL_MS, nonce: randomBytes(12).toString('hex') })).toString('base64url');
  const signature = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}
function verifyToken(token: string): { sub: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeEqual(signature, expected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { sub?: unknown; exp?: unknown };
    if (typeof decoded.sub !== 'string' || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) return null;
    return { sub: decoded.sub, exp: decoded.exp };
  } catch { return null; }
}
function getBearer(req: VercelRequest): string {
  const header = req.headers.authorization;
  const value = Array.isArray(header) ? header[0] : header || '';
  return value.startsWith('Bearer ') ? value.slice(7).trim() : '';
}
function rateAllowed(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 8) return false;
  entry.count += 1;
  return true;
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  const actionValue = req.query.action;
  const action = Array.isArray(actionValue) ? actionValue[0] : actionValue;
  const method = req.method || 'GET';
  const ipHeader = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(ipHeader) ? ipHeader[0] : ipHeader || 'unknown').split(',')[0].trim();

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (action === 'status' && method === 'GET') {
    res.status(200).json({ configured: true, claimed: false });
    return;
  }
  if (action === 'setup') {
    res.status(410).json({ error: 'Admin setup is disabled. Use the configured admin login.' });
    return;
  }
  if (action === 'login' && method === 'POST') {
    if (!rateAllowed(ip)) {
      res.status(429).json({ error: 'Too many failed attempts. Please wait a few minutes.' });
      return;
    }
    const body = (req.body || {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const expected = credentials();
    if (!safeEqual(username, expected.username) || !safeEqual(password, expected.password)) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }
    attempts.delete(ip);
    res.status(200).json({ ok: true, token: makeToken(expected.username), username: expected.username });
    return;
  }
  if (action === 'verify' && method === 'GET') {
    const payload = verifyToken(getBearer(req));
    if (!payload) {
      res.status(401).json({ valid: false });
      return;
    }
    res.status(200).json({ valid: true, username: payload.sub });
    return;
  }
  if (action === 'logout' && method === 'POST') {
    // Tokens expire after 8 hours. Client drops the in-memory token on logout.
    res.status(200).json({ ok: true });
    return;
  }
  res.status(404).json({ error: 'Not found' });
}
