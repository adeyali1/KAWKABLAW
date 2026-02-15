
-- Update embedding column to 1024 dimensions (E5-Large)
ALTER TABLE article_embeddings ALTER COLUMN embedding TYPE vector(1024);

-- Update matching function to accept 1024 dimensions
CREATE OR REPLACE FUNCTION match_law_articles (
  query_embedding vector(1024),
  match_threshold float,
  match_count int,
  filter_jurisdiction text DEFAULT null,
  filter_category text DEFAULT null
)
RETURNS TABLE (
  id uuid,
  content text,
  article_number text,
  law_name text,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    la.id,
    la.content,
    la.article_number,
    lc.name as law_name,
    1 - (ae.embedding <=> query_embedding) as similarity
  FROM article_embeddings ae
  JOIN law_articles la ON ae.article_id = la.id
  JOIN law_versions lv ON la.version_id = lv.id
  JOIN law_collections lc ON lv.collection_id = lc.id
  WHERE 1 - (ae.embedding <=> query_embedding) > match_threshold
  AND (filter_jurisdiction IS NULL OR lc.jurisdiction = filter_jurisdiction)
  AND (filter_category IS NULL OR lc.category = filter_category)
  ORDER BY ae.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
