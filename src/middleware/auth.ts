import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifyAdminToken } from '../lib/admin-auth.ts';
import { getOrCreateUser } from '../db/users.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  isPhoneAdmin?: boolean;
  adminPhone?: string;
  dbUser?: {
    id: number;
    uid: string;
    email: string;
    fullName: string | null;
    phone: string | null;
    role: string;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sessão necessária. Por favor inicie sessão.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Token inválido.' });
    return;
  }

  // Allow verified phone+password admin token on protected admin routes
  if (token.startsWith('adm.')) {
    const adminPayload = verifyAdminToken(token);
    if (adminPayload) {
      req.isPhoneAdmin = true;
      req.adminPhone = adminPayload.phone;
      next();
      return;
    }
    res.status(401).json({ error: 'Sessão administrativa expirada. Entre novamente.' });
    return;
  }

  const hasDb = Boolean(process.env['SQL_HOST']?.trim() && process.env['SQL_DB_NAME']?.trim());

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    if (!hasDb) {
      res.status(503).json({
        error: 'A base de dados de clientes ainda não está ligada neste servidor.',
      });
      return;
    }
    const dbUser = await getOrCreateUser(
      decoded.uid,
      decoded.email ?? '',
      typeof decoded.name === 'string' ? decoded.name : undefined,
    );
    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Sessão expirada ou inválida. Inicie sessão novamente.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.startsWith('adm.')) {
    next();
    return;
  }

  const hasDb = Boolean(process.env['SQL_HOST']?.trim() && process.env['SQL_DB_NAME']?.trim());
  if (!hasDb) {
    next();
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await getOrCreateUser(
      decoded.uid,
      decoded.email ?? '',
      typeof decoded.name === 'string' ? decoded.name : undefined,
    );
  } catch {
    // Proceed as guest if optional token fails
  }
  next();
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  if (req.isPhoneAdmin) {
    next();
    return;
  }
  if (!req.dbUser) {
    res.status(401).json({ error: 'Autenticação necessária.' });
    return;
  }
  if (req.dbUser.role !== 'admin') {
    res.status(403).json({ error: 'Acesso restrito à administração da GM FASHION.' });
    return;
  }
  next();
};
