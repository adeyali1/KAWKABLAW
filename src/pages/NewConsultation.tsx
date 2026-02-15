
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Loader2, MessageSquare, Scale, BookOpen, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';

interface Template {
  id: string;
  name: string;
  description: string;
  behavior_mode: string;
  tone: string;
  is_active: boolean;
  system_prompt?: string;
  restriction_level?: string;
  citation_rule?: string;
}

export default function NewConsultation() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('default');
  const [starting, setStarting] = useState(false);

  const DEFAULT_TEMPLATE: Template = {
    id: 'default',
    name: 'المساعد القانوني القياسي',
    description: 'سلوك النظام الافتراضي. الأفضل للاستفسارات القانونية العامة والنصائح القياسية.',
    behavior_mode: 'structured_legal',
    tone: 'professional',
    is_active: true
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from('prompt_templates')
        .select('*')
        .eq('is_active', true)
        .order('name');
      
      if (error) throw error;
      setTemplates(data || []);
    } catch (err) {
      console.error('Error fetching templates:', err);
    } finally {
      setLoadingTemplates(false);
    }
  };

  const getSelectedTemplate = () => {
      if (selectedTemplateId === 'default') return DEFAULT_TEMPLATE;
      return templates.find(t => t.id === selectedTemplateId) || DEFAULT_TEMPLATE;
  };

  const startSession = async () => {
    if (starting) return;
    setStarting(true);
    try {
      setError(null);
      const { data: { session } } = await supabase.auth.getSession();
      
      // Construct prompt_config from selected template
      const selected = getSelectedTemplate();
      let prompt_config = {};
      
      if (selected.id !== 'default') {
        prompt_config = {
          template_id: selected.id,
          template_name: selected.name,
          behavior_mode: selected.behavior_mode,
          tone: selected.tone,
          system_prompt: selected.system_prompt,
          restriction_level: selected.restriction_level,
          citation_rule: selected.citation_rule
        };
      }

      const response = await fetch('/api/consultations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          title: 'محادثة قانونية جديدة',
          description: '', // Empty description to prevent auto-message
          category: 'general',
          urgency: 'medium',
          jurisdiction: 'Jordan', // Default, user can change in chat
          prompt_config // Pass the config
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'فشل إنشاء الاستشارة');
      }

      const data = await response.json();
      // Redirect directly to the chat interface
      navigate(`/consultations/${data.consultation.id}`);
    } catch (error: any) {
      console.error('Error starting chat:', error);
      setError(error.message || 'فشل الاتصال');
      setStarting(false);
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="bg-red-50 p-4 rounded-full mb-4">
          <div className="h-12 w-12 text-red-500 flex items-center justify-center font-bold text-2xl">!</div>
        </div>
        <h2 className="text-xl font-bold text-slate-900">خطأ في الاتصال</h2>
        <p className="text-slate-500 mt-2 mb-6 max-w-md">{error}</p>
        <Button onClick={startSession} variant="primary">
          حاول مرة أخرى
        </Button>
      </div>
    );
  }

  if (loadingTemplates) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Loader2 className="h-12 w-12 text-primary-500 animate-spin mb-4" />
        <p className="text-slate-500">جاري تحميل النماذج...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center p-3 bg-primary-100 rounded-xl mb-4">
          <Scale className="h-8 w-8 text-primary-600" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">بدء استشارة جديدة</h1>
        <p className="text-slate-500">اختر نموذج الذكاء الاصطناعي لبدء جلستك القانونية.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6">
          <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">اختر النموذج</h3>
          
          <div className="mb-6">
             <div className="relative">
                <BookOpen className="absolute right-3 top-3.5 h-5 w-5 text-slate-400" />
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="w-full pr-10 pl-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none appearance-none cursor-pointer text-right"
                  dir="rtl"
                >
                  <option value="default">المساعد القانوني القياسي (الافتراضي)</option>
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <div className="absolute left-3 top-4 pointer-events-none">
                  <svg className="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
             </div>
          </div>

          {/* Selected Template Details */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
             <div className="flex items-start gap-4">
               <div className="p-2 bg-white rounded-lg border border-slate-200 shadow-sm text-primary-600">
                 {selectedTemplateId === 'default' ? <Scale className="h-6 w-6" /> : <BookOpen className="h-6 w-6" />}
               </div>
               <div>
                 <h4 className="font-bold text-slate-900 mb-1">{getSelectedTemplate().name}</h4>
                 <p className="text-sm text-slate-600 leading-relaxed">
                   {getSelectedTemplate().description}
                 </p>
                 {selectedTemplateId !== 'default' && (
                    <div className="mt-3 flex gap-2">
                       <span className="text-xs px-2 py-1 bg-white border border-slate-200 rounded-md text-slate-500 font-medium">
                         النمط: {getSelectedTemplate().behavior_mode}
                       </span>
                       <span className="text-xs px-2 py-1 bg-white border border-slate-200 rounded-md text-slate-500 font-medium">
                         النبرة: {getSelectedTemplate().tone}
                       </span>
                    </div>
                 )}
               </div>
             </div>
          </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end">
          <Button 
            onClick={startSession} 
            variant="primary" 
            className="w-full md:w-auto min-w-[150px]"
            disabled={starting}
          >
            {starting ? (
              <>
                <Loader2 className="h-4 w-4 ml-2 animate-spin" />
                جاري البدء...
              </>
            ) : (
              <>
                بدء الجلسة
                <MessageSquare className="h-4 w-4 mr-2" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
