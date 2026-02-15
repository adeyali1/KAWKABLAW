
-- Allow admin write access to Law Tables
CREATE POLICY "Admin write access law_versions" ON law_versions 
FOR ALL USING (
  auth.uid() IN (SELECT id FROM users WHERE role = 'admin')
);

CREATE POLICY "Admin write access law_articles" ON law_articles 
FOR ALL USING (
  auth.uid() IN (SELECT id FROM users WHERE role = 'admin')
);

CREATE POLICY "Admin write access article_embeddings" ON article_embeddings 
FOR ALL USING (
  auth.uid() IN (SELECT id FROM users WHERE role = 'admin')
);

-- Ensure service role bypasses RLS (usually true by default, but good to be explicit/safe)
ALTER TABLE law_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE law_articles FORCE ROW LEVEL SECURITY;
ALTER TABLE article_embeddings FORCE ROW LEVEL SECURITY;
