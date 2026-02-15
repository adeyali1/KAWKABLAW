-- Add jurisdiction to documents
ALTER TABLE public.documents 
ADD COLUMN IF NOT EXISTS jurisdiction TEXT NOT NULL DEFAULT 'General';

-- Add jurisdiction to consultations
ALTER TABLE public.consultations 
ADD COLUMN IF NOT EXISTS jurisdiction TEXT NOT NULL DEFAULT 'General';

-- Create prompt_templates table for dynamic prompt engineering
CREATE TABLE IF NOT EXISTS public.prompt_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    system_prompt TEXT NOT NULL,
    is_active BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add RLS policies for prompt_templates
ALTER TABLE public.prompt_templates ENABLE ROW LEVEL SECURITY;

-- Allow admins to do everything with templates
CREATE POLICY "Admins can manage prompt templates"
    ON public.prompt_templates
    FOR ALL
    USING (public.is_admin());

-- Allow authenticated users to read active templates (if needed, though usually system reads this)
CREATE POLICY "Users can view active templates"
    ON public.prompt_templates
    FOR SELECT
    USING (true);

-- Update match_documents function to support jurisdiction filtering
CREATE OR REPLACE FUNCTION match_documents (
  query_embedding vector(384),
  match_threshold float,
  match_count int,
  filter_jurisdiction text DEFAULT 'General'
)
RETURNS TABLE (
  id uuid,
  chunk_content text,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    de.id,
    de.chunk_content,
    1 - (de.embedding <=> query_embedding) as similarity
  FROM document_embeddings de
  JOIN documents d ON de.document_id = d.id
  WHERE 1 - (de.embedding <=> query_embedding) > match_threshold
  AND (
      filter_jurisdiction = 'General' 
      OR d.jurisdiction = filter_jurisdiction 
      OR d.jurisdiction = 'General'
  )
  ORDER BY de.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
