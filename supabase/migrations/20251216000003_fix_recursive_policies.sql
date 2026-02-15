-- Create a security definer function to check admin role without triggering RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop recursive policies
DROP POLICY IF EXISTS "Admins can manage all users" ON public.users;
DROP POLICY IF EXISTS "Admins can view all consultations" ON public.consultations;
DROP POLICY IF EXISTS "System/Admins can insert responses" ON public.responses;
DROP POLICY IF EXISTS "Admins can manage documents" ON public.documents;
DROP POLICY IF EXISTS "Admins can manage embeddings" ON public.document_embeddings;
DROP POLICY IF EXISTS "Admins can view all audit logs" ON public.audit_logs;

-- Re-create policies using the security definer function
CREATE POLICY "Admins can manage all users" ON public.users FOR ALL USING (
    is_admin()
);

CREATE POLICY "Admins can view all consultations" ON public.consultations FOR ALL USING (
    is_admin()
);

CREATE POLICY "System/Admins can insert responses" ON public.responses FOR INSERT WITH CHECK (
    is_admin() OR auth.role() = 'service_role'
);

CREATE POLICY "Admins can manage documents" ON public.documents FOR ALL USING (
    is_admin()
);

CREATE POLICY "Admins can manage embeddings" ON public.document_embeddings FOR ALL USING (
    is_admin()
);

CREATE POLICY "Admins can view all audit logs" ON public.audit_logs FOR SELECT USING (
    is_admin()
);
