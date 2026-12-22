import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Server Supabase credentials are not configured.');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

export function hashPassword(password) {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$32768$8$1$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

export function verifyPassword(password, encoded) {
  if (!encoded || typeof encoded !== 'string') return false;
  const [scheme, n, r, p, saltText, keyText] = encoded.split('$');
  if (scheme !== 'scrypt' || !saltText || !keyText) return false;
  try {
    const salt = Buffer.from(saltText, 'base64url');
    const expected = Buffer.from(keyText, 'base64url');
    const actual = scryptSync(password, salt, expected.length, {
      N: Number(n), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024
    });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function signPayload(payload) {
  const secret = process.env.APP_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('APP_SESSION_SECRET must be configured with at least 32 characters.');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${signature}`;
}

export function verifyPayload(token) {
  if (!token || typeof token !== 'string') return null;
  const secret = process.env.APP_SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  const [body, receivedSignature] = token.split('.');
  if (!body || !receivedSignature) return null;
  const expected = createHmac('sha256', secret).update(body).digest();
  let received;
  try { received = Buffer.from(receivedSignature, 'base64url'); } catch { return null; }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getAdminSession(request, allowedRoles = ['admin']) {
  const token = request.cookies.get('app_session')?.value;
  const payload = verifyPayload(token);
  if (!payload?.userId || !allowedRoles.includes(payload.role)) return null;

  const supabase = getAdminClient();
  const { data, error } = await supabase
    .from('system_users')
    .select('id,name,username,role,status')
    .eq('id', payload.userId)
    .maybeSingle();

  if (error || !data || data.status !== 'aprovado' || data.role !== payload.role) return null;
  return data;
}
