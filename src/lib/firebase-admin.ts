import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const CLOCK_SKEW_SECONDS = 300; // 5 minutes tolerance

export interface DecodedFirebaseIdToken {
  uid: string;
  sub: string;
  aud: string;
  iss: string;
  exp: number;
  iat: number;
  auth_time?: number;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  [key: string]: unknown;
}

function resolveProjectId(): string | undefined {
  const fromEnv =
    process.env['FIREBASE_PROJECT_ID']?.trim() ||
    process.env['VITE_FIREBASE_PROJECT_ID']?.trim();
  if (fromEnv) return fromEnv;

  const candidates = [
    new URL('../../firebase-applet-config.json', import.meta.url),
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];
  for (const candidate of candidates) {
    try {
      const raw = fs.readFileSync(candidate, 'utf8');
      const parsed = JSON.parse(raw) as { projectId?: string };
      if (parsed.projectId) return parsed.projectId;
    } catch {
      // try next candidate
    }
  }
  return undefined;
}

const projectId = resolveProjectId();

let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiresAt = 0;

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = /max-age=(\d+)/i.exec(cacheControl);
  if (!match) return 3600;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 86400) : 3600;
}

async function getGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCertsExpiresAt) {
    return cachedCerts;
  }

  const response = await fetch(GOOGLE_CERTS_URL);
  if (!response.ok) {
    throw new Error(`Falha ao obter certificados públicos Firebase (HTTP ${response.status}).`);
  }

  const certs = (await response.json()) as Record<string, string>;
  const maxAgeSeconds = parseMaxAgeSeconds(response.headers.get('cache-control'));
  cachedCerts = certs;
  cachedCertsExpiresAt = now + maxAgeSeconds * 1000;
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const json = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(json) as T;
}

/**
 * Pure Node.js (built-in crypto + fetch) verifier for Firebase Auth ID tokens.
 * Replaces firebase-admin to eliminate ERR_REQUIRE_ESM from jwks-rsa/jose/lru-cache
 * on Node 20 and Vercel Serverless Functions.
 */
async function verifyFirebaseIdToken(idToken: string): Promise<DecodedFirebaseIdToken> {
  if (!projectId) {
    throw new Error('FIREBASE_PROJECT_ID não configurado.');
  }

  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Token Firebase inválido.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  if (!headerB64 || !payloadB64 || !signatureB64) {
    throw new Error('Token Firebase incompleto.');
  }

  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Cabeçalho de token Firebase inválido.');
  }

  let certs = await getGooglePublicCerts(false);
  let pem = certs[header.kid];
  if (!pem) {
    // Key rotation: retry once with fresh certificates
    certs = await getGooglePublicCerts(true);
    pem = certs[header.kid];
  }
  if (!pem) {
    throw new Error('Chave pública Firebase não encontrada para este token.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signature = Buffer.from(signatureB64, 'base64url');
  const validSignature = verifier.verify(pem, signature);
  if (!validSignature) {
    throw new Error('Assinatura do token Firebase inválida.');
  }

  const payload = decodeBase64UrlJson<Record<string, unknown>>(payloadB64);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  const exp = typeof payload['exp'] === 'number' ? payload['exp'] : 0;
  const iat = typeof payload['iat'] === 'number' ? payload['iat'] : 0;
  const authTime = typeof payload['auth_time'] === 'number' ? payload['auth_time'] : iat;
  const aud = typeof payload['aud'] === 'string' ? payload['aud'] : '';
  const iss = typeof payload['iss'] === 'string' ? payload['iss'] : '';
  const sub = typeof payload['sub'] === 'string' ? payload['sub'] : '';

  if (exp <= nowSeconds - CLOCK_SKEW_SECONDS) {
    throw new Error('Token Firebase expirado.');
  }
  if (iat > nowSeconds + CLOCK_SKEW_SECONDS) {
    throw new Error('Token Firebase emitido no futuro.');
  }
  if (authTime > nowSeconds + CLOCK_SKEW_SECONDS) {
    throw new Error('Hora de autenticação inválida.');
  }
  if (aud !== projectId) {
    throw new Error('Audiência do token Firebase inválida.');
  }
  if (iss !== expectedIssuer) {
    throw new Error('Emissor do token Firebase inválido.');
  }
  if (!sub || sub.length > 128) {
    throw new Error('Identificador de utilizador Firebase inválido.');
  }

  return {
    ...payload,
    uid: sub,
    sub,
    aud,
    iss,
    exp,
    iat,
    auth_time: authTime,
    email: typeof payload['email'] === 'string' ? payload['email'] : undefined,
    email_verified:
      typeof payload['email_verified'] === 'boolean' ? payload['email_verified'] : undefined,
    name: typeof payload['name'] === 'string' ? payload['name'] : undefined,
    picture: typeof payload['picture'] === 'string' ? payload['picture'] : undefined,
  };
}

export const adminAuth = {
  verifyIdToken: verifyFirebaseIdToken,
};
