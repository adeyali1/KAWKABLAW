import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './hooks/useAuthStore';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Home } from './pages/Home';
import { Chat } from './pages/Chat';
import Settings from './pages/Settings';
import Documents from './pages/Documents';
import ConsultationDetails from './pages/ConsultationDetails';
import Subscription from './pages/Subscription';
import { Layout } from './components/Layout';

// Auth Guard
function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, loading, checkUser } = useAuthStore();

  useEffect(() => {
    checkUser();
  }, [checkUser]);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-primary-900">Loading Kawkab AI...</div>;

  if (!user) return <Navigate to="/login" replace />;

  return children;
}

// Public Layout wrapper
function PublicLayout({ children }: { children: JSX.Element }) {
  const { checkUser } = useAuthStore();
  
  useEffect(() => {
    checkUser();
  }, [checkUser]);

  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
        <Route path="/features" element={<PublicLayout><div className="pt-20 text-center">Features Page (Coming Soon)</div></PublicLayout>} />
        <Route path="/pricing" element={<PublicLayout><div className="pt-20 text-center">Pricing Page (Coming Soon)</div></PublicLayout>} />
        
        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* Protected Routes */}
        <Route path="/dashboard" element={<RequireAuth><Layout><Chat /></Layout></RequireAuth>} />
        <Route path="/chat" element={<RequireAuth><Layout><Chat /></Layout></RequireAuth>} />
        <Route path="/chat/:id" element={<RequireAuth><Layout><ConsultationDetails /></Layout></RequireAuth>} />
        <Route path="/documents" element={<RequireAuth><Layout><Documents /></Layout></RequireAuth>} />
        <Route path="/settings" element={<RequireAuth><Layout><Settings /></Layout></RequireAuth>} />
        <Route path="/subscription" element={<RequireAuth><Layout><Subscription /></Layout></RequireAuth>} />
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
