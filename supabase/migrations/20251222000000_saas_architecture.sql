-- =================================================================
-- SAAS ARCHITECTURE UPGRADE: Multi-Tenancy & Law Versioning
-- =================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- -----------------------------------------------------------------
-- 1. MULTI-TENANCY (Organizations)
-- -----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.organizations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.organization_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(organization_id, user_id)
);

-- RLS for Organizations
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

-- Users can view organizations they are members of
CREATE POLICY "Users can view own organizations" ON public.organizations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.organization_members 
            WHERE organization_id = public.organizations.id 
            AND user_id = auth.uid()
        )
    );

-- Members can view membership info
CREATE POLICY "Users can view own memberships" ON public.organization_members
    FOR SELECT USING (user_id = auth.uid());


-- -----------------------------------------------------------------
-- 2. LAW VERSIONING & CONTENT
-- -----------------------------------------------------------------

-- Collections: Top-level grouping (e.g., "Jordan Labor Law")
CREATE TABLE IF NOT EXISTS public.law_collections (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    collection_uid TEXT NOT NULL UNIQUE, -- e.g., 'JOR-LAB-1996'
    name TEXT NOT NULL,
    description TEXT,
    jurisdiction TEXT NOT NULL, -- e.g., 'Jordan'
    category TEXT NOT NULL, -- e.g., 'Labor'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Versions: Specific iterations (e.g., "Original", "2023 Amendment")
CREATE TABLE IF NOT EXISTS public.law_versions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    collection_id UUID NOT NULL REFERENCES public.law_collections(id) ON DELETE CASCADE,
    version_name TEXT NOT NULL, -- e.g., '2023 Amendment'
    effective_date DATE,
    is_current BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Articles: The actual legal text
CREATE TABLE IF NOT EXISTS public.law_articles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    version_id UUID NOT NULL REFERENCES public.law_versions(id) ON DELETE CASCADE,
    article_uid TEXT NOT NULL, -- e.g., 'JOR-LAB-1996-CH1-ART2' (Not unique globally, as versions differ)
    article_number TEXT NOT NULL, -- e.g., '2' or '2-bis'
    title TEXT,
    content TEXT NOT NULL,
    
    -- Temporal Validity
    effective_from DATE,
    effective_to DATE,
    is_repealed BOOLEAN DEFAULT false,
    
    -- Metadata
    tags TEXT[],
    cross_references TEXT[],
    metadata JSONB DEFAULT '{}'::jsonb,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    
    -- Ensure we don't duplicate the same article UID within a single version
    UNIQUE(version_id, article_uid)
);

-- Embeddings: Vector representations of articles (Chunked)
-- Designed to be wiped and regenerated when switching models
CREATE TABLE IF NOT EXISTS public.article_embeddings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    article_id UUID NOT NULL REFERENCES public.law_articles(id) ON DELETE CASCADE,
    
    chunk_index INTEGER NOT NULL,
    chunk_content TEXT NOT NULL,
    
    -- Default to 1024 dims for intfloat/multilingual-e5-large
    -- Can be altered later for OpenAI (1536/3072)
    embedding vector(1024), 
    
    model_version TEXT NOT NULL, -- e.g., 'multilingual-e5-large-v1'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexing for Vectors (HNSW)
CREATE INDEX IF NOT EXISTS idx_article_embeddings_vec 
ON public.article_embeddings USING hnsw (embedding vector_cosine_ops);

-- Full Text Search Index for Hybrid Search
CREATE INDEX IF NOT EXISTS idx_law_articles_content_fts 
ON public.law_articles USING GIN (to_tsvector('arabic', content));

-- RLS for Law Data (Public Read, Admin Write)
ALTER TABLE public.law_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.law_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.law_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_embeddings ENABLE ROW LEVEL SECURITY;

-- Everyone can read laws
CREATE POLICY "Public read access laws" ON public.law_collections FOR SELECT USING (true);
CREATE POLICY "Public read access versions" ON public.law_versions FOR SELECT USING (true);
CREATE POLICY "Public read access articles" ON public.law_articles FOR SELECT USING (true);
CREATE POLICY "Public read access embeddings" ON public.article_embeddings FOR SELECT USING (true);

-- Only Admins (or System) can write
-- (Assuming we have an is_admin() function or checking role)
CREATE POLICY "Admin write access laws" ON public.law_collections 
    FOR ALL USING (auth.role() = 'service_role' OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

-- -----------------------------------------------------------------
-- 3. UPDATED MATCHING FUNCTION
-- -----------------------------------------------------------------

CREATE OR REPLACE FUNCTION match_law_articles (
  query_embedding vector(1024),
  match_threshold float,
  match_count int,
  filter_jurisdiction text DEFAULT NULL,
  filter_category text DEFAULT NULL
)
RETURNS TABLE (
  article_id uuid,
  article_number text,
  title text,
  chunk_content text,
  similarity float,
  law_name text,
  version_date date
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    la.id as article_id,
    la.article_number,
    la.title,
    ae.chunk_content,
    1 - (ae.embedding <=> query_embedding) as similarity,
    lc.name as law_name,
    lv.effective_date as version_date
  FROM article_embeddings ae
  JOIN law_articles la ON ae.article_id = la.id
  JOIN law_versions lv ON la.version_id = lv.id
  JOIN law_collections lc ON lv.collection_id = lc.id
  WHERE 1 - (ae.embedding <=> query_embedding) > match_threshold
  AND (filter_jurisdiction IS NULL OR lc.jurisdiction = filter_jurisdiction)
  AND (filter_category IS NULL OR lc.category = filter_category)
  AND lv.is_current = true -- Only search current laws by default
  ORDER BY ae.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
