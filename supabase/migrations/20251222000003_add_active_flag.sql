-- Migration: Add is_active to prompt_templates
ALTER TABLE public.prompt_templates ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
