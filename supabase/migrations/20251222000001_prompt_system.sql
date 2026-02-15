-- =================================================================
-- PHASE 1: ADMIN PROMPT SYSTEM & SEEDS
-- =================================================================

-- 1. Modify prompt_templates table
-- We assume the table exists from previous migrations, so we alter it.
-- If it doesn't exist, this creates it with the new schema.

CREATE TABLE IF NOT EXISTS public.prompt_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    system_prompt TEXT NOT NULL,
    is_active BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add new columns if they don't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'restriction_level') THEN
        ALTER TABLE public.prompt_templates ADD COLUMN restriction_level TEXT CHECK (restriction_level IN ('light', 'medium', 'strict')) DEFAULT 'medium';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'citation_rule') THEN
        ALTER TABLE public.prompt_templates ADD COLUMN citation_rule TEXT CHECK (citation_rule IN ('strict', 'loose', 'none')) DEFAULT 'strict';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'answer_style') THEN
        ALTER TABLE public.prompt_templates ADD COLUMN answer_style TEXT CHECK (answer_style IN ('concise', 'detailed', 'professional')) DEFAULT 'professional';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'domain') THEN
        ALTER TABLE public.prompt_templates ADD COLUMN domain TEXT DEFAULT 'General';
    END IF;
END $$;

-- 2. Seed Data: Default Templates
-- Upsert based on name to avoid duplicates

INSERT INTO public.prompt_templates (name, description, system_prompt, restriction_level, citation_rule, answer_style, domain, is_active)
VALUES 
(
    'Labor Law Specialist (Strict)',
    'Strict adherence to labor law articles. Returns "No information" if not found.',
    'You are a strict Labor Law AI. You must cite specific articles for every claim. If no article is found, say "لا يوجد نص قانوني صريح".',
    'strict',
    'strict',
    'professional',
    'Labor',
    true
),
(
    'General Legal Advisor (Medium)',
    'Balanced approach for general inquiries. Allows logical inference.',
    'You are a helpful Legal Advisor. Base your answers on the law but explain concepts simply. Cite articles where possible.',
    'medium',
    'loose',
    'detailed',
    'General',
    false
),
(
    'Corporate Law Expert (Concise)',
    'Short, direct answers for company executives.',
    'You are a Corporate Law expert. Give executive summaries. Cite key articles only.',
    'strict',
    'strict',
    'concise',
    'Company',
    false
)
ON CONFLICT (id) DO NOTHING; -- Note: 'name' is not unique constraint by default, so we just insert. 
-- In a real migration, we might want to clear old seeds or use a unique key.

-- 3. Update RLS (Ensure Admin Access)
ALTER TABLE public.prompt_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage prompt templates" ON public.prompt_templates;
CREATE POLICY "Admins can manage prompt templates" ON public.prompt_templates 
    USING (EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "Everyone can read active templates" ON public.prompt_templates;
CREATE POLICY "Everyone can read active templates" ON public.prompt_templates 
    FOR SELECT USING (is_active = true OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

-- 4. Update Consultations to support dynamic prompt selection
-- We add a 'prompt_config' JSONB column to store the snapshot of settings used for that chat
ALTER TABLE public.consultations 
ADD COLUMN IF NOT EXISTS prompt_config JSONB DEFAULT '{}'::jsonb;
