-- =================================================================
-- REFINED MIGRATION: LawBot Upgrade (Safe & Idempotent)
-- =================================================================

-- 1. Update Messages Table (Feedback System)
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS feedback TEXT;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS feedback_category TEXT;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS feedback_comment TEXT;

-- 2. Update Prompt Templates Table (Versioning & Modes)
ALTER TABLE public.prompt_templates ADD COLUMN IF NOT EXISTS version INT DEFAULT 1;
ALTER TABLE public.prompt_templates ADD COLUMN IF NOT EXISTS behavior_mode VARCHAR(50) DEFAULT 'custom';
ALTER TABLE public.prompt_templates ADD COLUMN IF NOT EXISTS tone VARCHAR(50) DEFAULT 'professional';

-- Add Check Constraint for behavior_mode safely
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'prompt_templates_behavior_mode_check') THEN
        ALTER TABLE public.prompt_templates 
        ADD CONSTRAINT prompt_templates_behavior_mode_check 
        CHECK (behavior_mode IN ('custom', 'structured_legal'));
    END IF;
END $$;

-- 3. Handle Self-Referencing Foreign Key Safely
ALTER TABLE public.prompt_templates ADD COLUMN IF NOT EXISTS parent_template_id UUID;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'prompt_templates_parent_template_id_fkey') THEN
        ALTER TABLE public.prompt_templates 
        ADD CONSTRAINT prompt_templates_parent_template_id_fkey 
        FOREIGN KEY (parent_template_id) 
        REFERENCES public.prompt_templates(id);
    END IF;
END $$;

-- 4. Recreate Analytics View
DROP VIEW IF EXISTS public.feedback_analytics;

CREATE VIEW public.feedback_analytics AS
SELECT 
    m.feedback_category,
    m.feedback,
    pt.name as template_name,
    COUNT(*) as count
FROM messages m
LEFT JOIN consultations c ON m.consultation_id = c.id
LEFT JOIN prompt_templates pt ON c.prompt_config->>'id' = pt.id::text
WHERE m.feedback IS NOT NULL
GROUP BY m.feedback_category, m.feedback, pt.name;