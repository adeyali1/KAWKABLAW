
import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { supabaseAdmin } from '../lib/supabase.js';
import { processConsultation } from '../lib/rag.js';

const router = Router();

router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { title, description, category, urgency, jurisdiction, prompt_config } = req.body;
    const user = req.user;

    // 1. Create consultation record
    // Use 'active' status as per new schema constraint
    const { data: consultation, error } = await supabaseAdmin
      .from('consultations')
      .insert({
        user_id: user.id,
        title,
        category,
        status: 'active',
        metadata: {
          description: description || 'New Chat Session',
          urgency,
          jurisdiction: jurisdiction || 'General',
          prompt_config: prompt_config || {}
        }
      })
      .select()
      .single();

    if (error) throw error;

    // 2. Only create initial message if description is meaningful
    // Skip if it's the default auto-message or empty
    if (description && description !== 'Started via instant chat' && description !== 'New Chat Session') {
        await supabaseAdmin.from('messages').insert({
          consultation_id: consultation.id,
          sender_type: 'user',
          content: description
        });

        // Trigger processing
        processConsultation(consultation.id, description).catch(err => 
          console.error('Background processing failed:', err)
        );
    } else {
        // Optionally insert a system welcome message?
        // Or leave it empty for the frontend to show templates.
    }

    res.status(201).json({ success: true, consultation });

  } catch (error: any) {
    console.error('Create consultation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// NEW: SSE Endpoint for Streaming
router.get('/:id/stream', requireAuth, async (req: AuthRequest, res) => {
    const { id } = req.params;
    const { query } = req.query; // The message text to process

    if (!query) return res.status(400).send('Query required');

    // Headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendEvent = (type: string, data: any) => {
        res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    // Initial keep-alive event
    sendEvent('connected', { status: 'ok' });

    try {
        // 1. Save User Message
        const { data: userMsg, error: msgError } = await supabaseAdmin
            .from('messages')
            .insert({
                consultation_id: id,
                sender_type: 'user',
                content: String(query) // Ensure string
            })
            .select()
            .single();
        
        if (msgError) throw msgError;

        // 2. Process & Stream
        // Pass a callback to receive tokens
        await processConsultation(id, String(query), null, (token) => {
            sendEvent('token', { content: token });
        });

        // 3. Final Event
        sendEvent('done', { status: 'completed' });
        res.end();

    } catch (error: any) {
        console.error('Streaming error:', error);
        // If headers sent, send event. Else send json.
        // We already flushed headers.
        sendEvent('error', { message: error.message || 'Unknown stream error' });
        res.end();
    }
});

router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const { data: consultation, error } = await supabaseAdmin
      .from('consultations')
      .select(`
        *,
        messages (*)
      `)
      .eq('id', id)
      .order('created_at', { foreignTable: 'messages', ascending: true })
      .single();
    
    if (error || !consultation) {
      return res.status(404).json({ error: 'Not found' });
    }

    // Check ownership or admin
    if (consultation.user_id !== user.id) {
       // Check if admin
       const { data: userData } = await supabaseAdmin.from('users').select('role').eq('id', user.id).single();
       if (userData?.role !== 'admin') {
         return res.status(403).json({ error: 'Unauthorized' });
       }
    }

    res.json({ success: true, consultation });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// NEW: PATCH endpoint for updating configuration (Moved to top level)
router.patch('/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
    const { id } = req.params;
    const { jurisdiction, category, prompt_config } = req.body;
    
    const updateData: any = {};
    if (jurisdiction) updateData.jurisdiction = jurisdiction;
    if (category) updateData.category = category;
    if (prompt_config) updateData.prompt_config = prompt_config;
    
    const { data, error } = await supabaseAdmin
        .from('consultations')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
        
    if (error) throw error;
    res.json({ success: true, consultation: data });
    } catch (error: any) {
    res.status(500).json({ error: error.message });
    }
});

router.post('/:id/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const user = req.user;

    if (!content) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    // Check ownership (simplified)
    const { data: consultation } = await supabaseAdmin
      .from('consultations')
      .select('user_id')
      .eq('id', id)
      .single();
      
    if (!consultation) return res.status(404).json({ error: 'Consultation not found' });
    
    // Check if user owns it or is admin
    if (consultation.user_id !== user.id) {
       const { data: userData } = await supabaseAdmin.from('users').select('role').eq('id', user.id).single();
       if (userData?.role !== 'admin') {
         return res.status(403).json({ error: 'Unauthorized' });
       }
    }
    
    // 1. Save user message
    const { data: message, error } = await supabaseAdmin
      .from('messages')
      .insert({
        consultation_id: id,
        sender_type: 'user',
        content
      })
      .select()
      .single();

    if (error) throw error;

    // 2. Trigger AI processing (async)
    // We don't await this so the user gets a quick response that their message was sent
    processConsultation(id, content).catch(err => 
      console.error('Background processing failed:', err)
    );

    res.status(201).json({ success: true, message });

  } catch (error: any) {
    console.error('Send message error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
