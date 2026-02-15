import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { supabaseAdmin } from '../lib/supabase.js';

const router = Router();

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    // Check if admin
    const user = req.user;
    const { data: userData } = await supabaseAdmin.from('users').select('role').eq('id', user.id).single();
    
    if (userData?.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const { data: settings, error } = await supabaseAdmin
      .from('system_settings')
      .select('key, value')
      .eq('key', 'system_prompt')
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 is no rows found
       throw error;
    }

    res.json({ 
      success: true, 
      value: settings?.value || '' 
    });

  } catch (error: any) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { value } = req.body;
    const user = req.user;

    // Check if admin
    const { data: userData } = await supabaseAdmin.from('users').select('role').eq('id', user.id).single();
    
    if (userData?.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const { data, error } = await supabaseAdmin
      .from('system_settings')
      .upsert({
        key: 'system_prompt',
        value,
        updated_by: user.id,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, settings: data });

  } catch (error: any) {
    console.error('Save settings error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
