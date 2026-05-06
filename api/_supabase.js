import { createClient } from '@supabase/supabase-js';

export function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

export function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export function isAdmin(req) {
  const secret = req.headers['x-admin-secret'] || req.query?.secret;
  return Boolean(process.env.ADMIN_SECRET && secret === process.env.ADMIN_SECRET);
}

export function normalizeOrigin(origin = '') {
  try {
    return new URL(origin).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

export function isClientAllowedOnDomain(client, origin) {
  if (!client.domain) return true;
  const expected = String(client.domain).replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].toLowerCase();
  const actual = normalizeOrigin(origin);
  return expected && actual === expected;
}

export function getAccess(client, origin) {
  if (!client) return { allowed: false, reason: 'client_not_found' };
  if (!isClientAllowedOnDomain(client, origin)) return { allowed: false, reason: 'domain_not_allowed' };
  if (!['trial', 'active'].includes(client.status)) return { allowed: false, reason: 'subscription_inactive' };
  if (!client.paid_until) return { allowed: false, reason: 'paid_until_missing' };
  if (new Date(client.paid_until).getTime() < Date.now()) return { allowed: false, reason: 'subscription_expired' };
  return { allowed: true, reason: 'ok' };
}
