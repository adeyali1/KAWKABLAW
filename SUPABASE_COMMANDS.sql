-- =================================================================
-- ENHANCEMENT UPDATE: Strict RAG, Auditing, & Feedback
-- =================================================================

-- 1. Create Audit Logs Table
-- This will track every query, what documents were found, and the AI's decision.
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    consultation_id UUID REFERENCES public.consultations(id),
    user_query TEXT,
    retrieved_chunks JSONB, -- Stores: [{id, name, similarity, content_snippet}]
    ai_response TEXT,
    confidence_score FLOAT, -- New metric
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Admins can view audit logs" ON public.audit_logs;
CREATE POLICY "Admins can view audit logs" ON public.audit_logs 
    FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "System can insert audit logs" ON public.audit_logs;
CREATE POLICY "System can insert audit logs" ON public.audit_logs 
    FOR INSERT WITH CHECK (true); 


-- 2. Add Feedback & Metadata to Messages
-- We need to know if the user liked the answer and what sources were used.
ALTER TABLE public.messages 
ADD COLUMN IF NOT EXISTS feedback TEXT CHECK (feedback IN ('thumbs_up', 'thumbs_down')),
ADD COLUMN IF NOT EXISTS citation_metadata JSONB; -- Stores: [{name: 'Law.pdf', page: 5}]


-- 3. Upgrade Match Documents Function (Hybrid Filtering)
-- Now supports filtering by Jurisdiction AND Category, and returns File Names.

-- IMPORTANT: Drop ALL potential previous versions to avoid "not unique" errors
DROP FUNCTION IF EXISTS match_documents(vector(384), float, int, text);
DROP FUNCTION IF EXISTS match_documents(vector(384), float, int, text, text);
DROP FUNCTION IF EXISTS match_documents(vector, float, int, text); -- Generic vector catch-all

CREATE OR REPLACE FUNCTION match_documents (
  query_embedding vector(384),
  match_threshold float,
  match_count int,
  filter_jurisdiction text DEFAULT 'General',
  filter_category text DEFAULT 'All'
)
RETURNS TABLE (
  id uuid,
  chunk_content text,
  document_name text, -- Returns the file name for citation
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    de.id,
    de.chunk_content,
    d.file_name::text as document_name,
    1 - (de.embedding <=> query_embedding) as similarity
  FROM document_embeddings de
  JOIN documents d ON de.document_id = d.id
  WHERE 1 - (de.embedding <=> query_embedding) > match_threshold
  AND (
      filter_jurisdiction = 'General' 
      OR d.jurisdiction = filter_jurisdiction 
      OR d.jurisdiction = 'General'
  )
  AND (
      filter_category = 'All' 
      OR filter_category = 'general' -- Handle default frontend value
      OR d.category = filter_category
      OR (filter_category = 'employment' AND d.category = 'labor') -- Map 'employment' to 'labor'
  )
  ORDER BY de.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- 4. Create Prompt Templates Table (For Admin Dashboard)
CREATE TABLE IF NOT EXISTS public.prompt_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    system_prompt TEXT NOT NULL,
    is_active BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.prompt_templates ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Admins can manage prompt templates" ON public.prompt_templates;
CREATE POLICY "Admins can manage prompt templates" ON public.prompt_templates 
    USING (public.is_admin());

-- 5. Verify Success
SELECT 'Enhancement Update Completed Successfully' as status;
