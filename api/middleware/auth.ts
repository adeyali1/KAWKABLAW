import { Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '../lib/supabase.js';

export interface AuthRequest extends Request {
  user?: any;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  // Check header first
  let token = req.headers.authorization?.split(' ')[1];
  let tokenSource = 'header';

  // Fallback to query param (needed for SSE/EventSource)
  if (!token && req.query.token) {
    token = req.query.token as string;
    tokenSource = 'query';
  }

  if (!token) {
    console.log('[Auth] Missing token. Headers:', req.headers, 'Query:', req.query);
    return res.status(401).json({ error: 'Missing authorization token' });
  }

  try {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      console.error(`[Auth] Invalid token (${tokenSource}):`, error?.message);
      return res.status(401).json({ error: 'Invalid token' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('[Auth] Internal error verifying token:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
