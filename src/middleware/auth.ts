import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateProfile, type ProfileRecord } from '../db/repository.ts';

export interface AuthRequest extends Request {
  authUser?: DecodedIdToken;
  profile?: ProfileRecord;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'অননুমোদিত অ্যাক্সেস: অনুগ্রহ করে লগইন করুন।' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'অননুমোদিত অ্যাক্সেস: টোকেন পাওয়া যায়নি।' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.authUser = decoded;
    req.profile = await getOrCreateProfile({
      uid: decoded.uid,
      email: decoded.email ?? '',
      displayName: decoded.name ?? '',
      photoUrl: decoded.picture ?? '',
    });
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(401).json({ error: 'আপনার সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় লগইন করুন।' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  if (!req.profile) {
    res.status(401).json({ error: 'অনুগ্রহ করে লগইন করুন।' });
    return;
  }
  if (req.profile.role !== 'admin') {
    res.status(403).json({ error: 'এই সেকশনটি শুধুমাত্র অ্যাডমিনদের জন্য সংরক্ষিত।' });
    return;
  }
  next();
};
