
import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { processConsultation } from '../lib/rag.js';

const router = Router();

// POST /api/admin/chat/test - Test chat with specific config
router.post('/test', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { message, prompt_config } = req.body;
    
    // Validate Admin Role (Optional)
    // const { data: user } = await supabaseAdmin.from('users').select('role').eq('id', req.user.id).single();
    // if (user?.role !== 'admin') return res.status(403).json({ error: 'Unauthorized' });

    if (!message) return res.status(400).json({ error: 'Message is required' });

    console.log('--- Admin Test Chat ---');
    console.log('Query:', message);
    console.log('Config Override:', prompt_config);

    // Call RAG with 'test-mode' ID and Config Override
    const result = await processConsultation('test-mode', message, prompt_config);

    res.json(result);

  } catch (error: any) {
    console.error('Test chat error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
