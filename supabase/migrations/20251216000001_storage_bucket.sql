INSERT INTO storage.buckets (id, name, public) 
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Admins can upload documents" ON storage.objects
FOR INSERT WITH CHECK (
    bucket_id = 'documents' AND 
    (SELECT role FROM public.users WHERE id = auth.uid()) = 'admin'
);

CREATE POLICY "Admins can delete documents" ON storage.objects
FOR DELETE USING (
    bucket_id = 'documents' AND 
    (SELECT role FROM public.users WHERE id = auth.uid()) = 'admin'
);

CREATE POLICY "Users can view active documents" ON storage.objects
FOR SELECT USING (
    bucket_id = 'documents' AND
    (auth.role() = 'authenticated')
);
