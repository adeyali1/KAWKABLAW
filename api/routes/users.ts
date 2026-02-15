
import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { supabaseAdmin } from '../lib/supabase.js';

const router = Router();

// GET /api/users - List all users (Admin only)
router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    // Verify admin status
    // Note: In production, you might want to cache this or use a middleware
    const { data: userData } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', req.user.id)
      .single();

    if (userData?.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    const { data: users, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json(users);
  } catch (error: any) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/users - Create a new user (Admin only)
router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { email, password, name, role } = req.body;

    // Verify admin status
    const { data: userData } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', req.user.id)
      .single();

    if (userData?.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    // 1. Create user in Supabase Auth
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name }
    });

    if (authError) throw authError;

    if (!authUser.user) {
       throw new Error('Failed to create user in Auth system');
    }

    // 2. Create user profile in public.users
    // Note: If you have a trigger on auth.users insert, this might be redundant or cause a conflict.
    // We will try to upsert to be safe, assuming id matches.
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('users')
      .upsert({
        id: authUser.user.id,
        email: email,
        name: name,
        role: role || 'client',
        is_active: true
      })
      .select()
      .single();

    if (profileError) throw profileError;

    res.status(201).json(profile);

  } catch (error: any) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: error.message });
  }
});

// PATCH /api/users/:id/status - Toggle user active status (Admin only)
router.patch('/:id/status', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (typeof is_active !== 'boolean') {
        return res.status(400).json({ error: 'is_active must be a boolean' });
    }

    // Verify admin status
    const { data: userData } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', req.user.id)
      .single();

    if (userData?.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    // Update public.users
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({ is_active })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    
    // Optional: Ban/Unban in Supabase Auth if supported/needed
    // if (is_active === false) await supabaseAdmin.auth.admin.banUser(id);

    res.json(data);
  } catch (error: any) {
    console.error('Error updating user status:', error);
    res.status(500).json({ error: error.message });
  }
});

// PATCH /api/users/:id/role - Update user role (Admin only)
router.patch('/:id/role', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Verify admin status
    const { data: userData } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', req.user.id)
      .single();

    if (userData?.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    // Update target user
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({ role })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    res.json(data);
  } catch (error: any) {
    console.error('Error updating user role:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
