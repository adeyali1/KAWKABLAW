
import { Router } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { supabaseAdmin } from '../lib/supabase.js';

const router = Router();

// POST /api/messages/:id/feedback
router.post('/:id/feedback', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { feedback, category, comment } = req.body; // Expanded fields
    const user = req.user;

    if (!['thumbs_up', 'thumbs_down', null].includes(feedback)) {
      return res.status(400).json({ error: 'Invalid feedback value' });
    }

    // Check ownership/access (via consultation)
    // First, get the message to find the consultation_id
    const { data: message, error: msgError } = await supabaseAdmin
        .from('messages')
        .select('consultation_id')
        .eq('id', id)
        .single();

    if (msgError || !message) {
        return res.status(404).json({ error: 'Message not found' });
    }

    // Verify user has access to this consultation
    const { data: consultation } = await supabaseAdmin
        .from('consultations')
        .select('user_id')
        .eq('id', message.consultation_id)
        .single();

    if (!consultation) return res.status(404).json({ error: 'Consultation not found' });

    const { data: userData } = await supabaseAdmin.from('users').select('role').eq('id', user.id).single();
    const isAdmin = userData?.role === 'admin';

    if (consultation.user_id !== user.id && !isAdmin) {
        return res.status(403).json({ error: 'Unauthorized' });
    }

    // Update feedback with new fields
    const updatePayload: any = { feedback };
    if (category !== undefined) updatePayload.feedback_category = category;
    if (comment !== undefined) updatePayload.feedback_comment = comment;

    const { data: updatedMessage, error } = await supabaseAdmin
      .from('messages')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, message: updatedMessage });

  } catch (error: any) {
    console.error('Feedback error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
