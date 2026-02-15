-- Truncate embeddings to avoid dimension mismatch errors
TRUNCATE TABLE public.document_embeddings;

-- Change vector dimension to 384 (for all-MiniLM-L6-v2)
ALTER TABLE public.document_embeddings ALTER COLUMN embedding TYPE vector(384);

-- Drop old function
DROP FUNCTION IF EXISTS match_documents;

-- Create new matching function with 384 dimensions
CREATE OR REPLACE FUNCTION match_documents (
  query_embedding vector(384),
  match_threshold float,
  match_count int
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
    document_embeddings.id,
    document_embeddings.chunk_content,
    1 - (document_embeddings.embedding <=> query_embedding) as similarity
  FROM document_embeddings
  WHERE 1 - (document_embeddings.embedding <=> query_embedding) > match_threshold
  ORDER BY document_embeddings.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Create messages table for chat history
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    consultation_id UUID NOT NULL REFERENCES public.consultations(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on messages
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Policies for messages
CREATE POLICY "Users can view messages of their consultations" ON public.messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.consultations c
            WHERE c.id = messages.consultation_id
            AND c.user_id = auth.uid()
        )
        OR 
        EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = auth.uid()
            AND u.role = 'admin'
        )
    );

CREATE POLICY "Users can insert messages to their consultations" ON public.messages
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.consultations c
            WHERE c.id = messages.consultation_id
            AND c.user_id = auth.uid()
        )
        OR 
        EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = auth.uid()
            AND u.role = 'admin'
        )
    );

-- Create system_settings table
CREATE TABLE IF NOT EXISTS public.system_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_by UUID REFERENCES public.users(id)
);

-- Enable RLS on system_settings
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Policies for system_settings
CREATE POLICY "Everyone can view system settings" ON public.system_settings
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage system settings" ON public.system_settings
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = auth.uid()
            AND u.role = 'admin'
        )
    );

-- Migrate existing data (Consultation description -> first user message)
INSERT INTO public.messages (consultation_id, role, content, created_at)
SELECT id, 'user', description, created_at
FROM public.consultations
WHERE description IS NOT NULL;

-- Migrate existing data (Responses -> assistant messages)
INSERT INTO public.messages (consultation_id, role, content, created_at)
SELECT consultation_id, 'assistant', content, created_at
FROM public.responses;
