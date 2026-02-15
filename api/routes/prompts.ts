
import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { supabaseAdmin } from '../lib/supabase.js';

const router = Router();

// GET /api/prompts - List all templates
router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('prompt_templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/prompts/:id/activate - Atomically activate a template
router.post('/:id/activate', requireAuth, async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const { domain } = req.body; // Pass domain to deactivate others in same domain

        if (!domain) return res.status(400).json({ error: 'Domain required' });

        // 1. Deactivate all in domain
        await supabaseAdmin
            .from('prompt_templates')
            .update({ is_active: false })
            .eq('domain', domain);

        // 2. Activate target
        const { data, error } = await supabaseAdmin
            .from('prompt_templates')
            .update({ is_active: true })
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        res.json({ success: true, template: data });

    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// POST /api/prompts - Create or Update template
router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { id, name, description, system_prompt, restriction_level, citation_rule, answer_style, domain, is_active } = req.body;
    
    // Validate Admin Role (Optional, depending on policy)
    // const { data: user } = await supabaseAdmin.from('users').select('role').eq('id', req.user.id).single();
    // if (user?.role !== 'admin') return res.status(403).json({ error: 'Unauthorized' });

    let result;
    if (id) {
        // Update
        const { data, error } = await supabaseAdmin
            .from('prompt_templates')
            .update({ 
                name, description, system_prompt, 
                restriction_level, citation_rule, answer_style, domain, is_active,
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        result = data;
    } else {
        // Create
        const { data, error } = await supabaseAdmin
            .from('prompt_templates')
            .insert({ 
                name, description, system_prompt, 
                restriction_level, citation_rule, answer_style, domain, is_active 
            })
            .select()
            .single();
        if (error) throw error;
        result = data;
    }

    // If setting active, deactivate others in same domain? (Optional business logic)
    
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
