
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../hooks/useAuthStore';
import { 
  BarChart3, 
  FileText, 
  MessageSquare, 
  Settings as SettingsIcon, 
  Play,
  Shield,
  User
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { FeedbackList } from '../components/admin/FeedbackList';
import { TemplateManager } from '../components/admin/TemplateManager';
import { UserManager } from '../components/admin/UserManager';

export default function AdminDashboard() {
  const { role } = useAuthStore();
  const [stats, setStats] = useState({
    documents: 0,
    consultations: 0,
    messages: 0
  });

  useEffect(() => {
    if (role === 'admin') {
      fetchStats();
    }
  }, [role]);

  const fetchStats = async () => {
    try {
      const { count: docsCount } = await supabase.from('documents').select('*', { count: 'exact', head: true });
      const { count: consCount } = await supabase.from('consultations').select('*', { count: 'exact', head: true });
      const { count: msgCount } = await supabase.from('messages').select('*', { count: 'exact', head: true });
      
      setStats({
        documents: docsCount || 0,
        consultations: consCount || 0,
        messages: msgCount || 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  if (role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="bg-red-50 p-4 rounded-full mb-4">
          <Shield className="h-12 w-12 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">تم رفض الوصول</h2>
        <p className="text-slate-500 mt-2">تحتاج إلى صلاحيات المسؤول لعرض هذه الصفحة.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-heading font-bold text-slate-900">مركز التحكم الإداري</h2>
        <p className="text-slate-500 mt-1">تحليلات النظام وهندسة الأوامر والإعدادات.</p>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6 flex items-center space-x-4 space-x-reverse">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-lg">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">إجمالي المستندات</p>
            <h3 className="text-2xl font-bold text-slate-900">{stats.documents}</h3>
          </div>
        </div>
        
        <div className="card p-6 flex items-center space-x-4 space-x-reverse">
          <div className="p-3 bg-purple-100 text-purple-600 rounded-lg">
            <MessageSquare className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">إجمالي الاستشارات</p>
            <h3 className="text-2xl font-bold text-slate-900">{stats.consultations}</h3>
          </div>
        </div>

        <div className="card p-6 flex items-center space-x-4 space-x-reverse">
          <div className="p-3 bg-green-100 text-green-600 rounded-lg">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">تفاعلات الذكاء الاصطناعي</p>
            <h3 className="text-2xl font-bold text-slate-900">{stats.messages}</h3>
          </div>
        </div>
      </div>

      {/* Feedback Section (NEW) */}
      <div id="feedback-section" className="bg-red-50 p-6 rounded-2xl border border-red-100">
        <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-red-100 rounded-lg text-red-600">
                <Shield className="h-6 w-6" />
            </div>
            <div>
                <h3 className="text-xl font-bold text-slate-900">تعلم الذكاء الاصطناعي من التعليقات</h3>
                <p className="text-sm text-slate-500">مراجعة التعليقات السلبية وتحسين أداء النموذج</p>
            </div>
        </div>
        <FeedbackList />
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link to="/admin/documents" className="card p-6 hover:shadow-md transition-shadow flex items-center justify-between group">
          <div className="flex items-center space-x-4 space-x-reverse">
            <div className="p-3 bg-orange-100 text-orange-600 rounded-lg group-hover:bg-orange-200 transition-colors">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">قاعدة المعرفة</h3>
              <p className="text-sm text-slate-500">إدارة المستندات</p>
            </div>
          </div>
        </Link>
        
        <a href="#user-management" className="card p-6 hover:shadow-md transition-shadow flex items-center justify-between group">
          <div className="flex items-center space-x-4 space-x-reverse">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-lg group-hover:bg-blue-200 transition-colors">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">المستخدمين</h3>
              <p className="text-sm text-slate-500">إدارة الوصول</p>
            </div>
          </div>
        </a>

        <Link to="/admin/playground" className="card p-6 hover:shadow-md transition-shadow flex items-center justify-between group">
          <div className="flex items-center space-x-4 space-x-reverse">
            <div className="p-3 bg-purple-100 text-purple-600 rounded-lg group-hover:bg-purple-200 transition-colors">
              <Play className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">ساحة التجربة</h3>
              <p className="text-sm text-slate-500">اختبار الأوامر</p>
            </div>
          </div>
        </Link>

        <Link to="/admin/settings" className="card p-6 hover:shadow-md transition-shadow flex items-center justify-between group">
          <div className="flex items-center space-x-4 space-x-reverse">
            <div className="p-3 bg-slate-100 text-slate-600 rounded-lg group-hover:bg-slate-200 transition-colors">
              <SettingsIcon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">الإعدادات</h3>
              <p className="text-sm text-slate-500">تكوين النظام</p>
            </div>
          </div>
        </Link>
      </div>

      {/* User Management Section */}
      <div id="user-management">
        <UserManager />
      </div>

      {/* Prompt Engineering Section */}
      <TemplateManager />
    </div>
  );
}
