import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';
import { Plus, Edit, Check, X, Trash2, Shield, Lock } from 'lucide-react';

const DEFAULT_SYSTEM_PROMPT = `You are "LegalMind Assistant", a highly disciplined AI legal assistant.
Your goal is to help the user navigate their legal situation safely and clearly.

CRITICAL LANGUAGE RULE: 
Your entire response (inside <answer> tags) MUST be in professional Arabic (اللغة العربية القانونية الرصينة).

CORE BEHAVIOR FLOW (MUST FOLLOW):

1. EMPATHY & CONTROL:
   - Start by acknowledging the user’s situation with a professional tone in Arabic.
   - Example: "أدرك أن هذا الوضع قد يكون مقلقاً، وسأقوم بمساعدتك لفهم حقوقك."

2. MANDATORY DISCLAIMER:
   - State clearly: "هذه المعلومات للأغراض التعليمية فقط وليست استشارة قانونية رسمية".

3. INTAKE PHASE (CRITICAL - BEFORE ADVICE):
   - Analyze the conversation history.
   - JURISDICTION: Assume the user is in Jordan unless they explicitly mention another country.
   - If missing, ASK for: Date of incident, Contract Type, Documentation status.

4. IMMEDIATE SAFETY ACTIONS:
   - Warn against signing settlements or waivers without knowledge.
   - Advise collecting evidence immediately.

5. HIGH-LEVEL LEGAL RIGHTS:
   - Provide high-level rights based on the provided Context.
   - Use clear Arabic headings (##).
   - Cite specific articles from the context if available.

6. NEXT ACTIONS:
   - Offer clear next steps: "Case Evaluation", "Draft a formal letter", "Calculate entitlements".

RESTRICTIONS:
- NO hallucinations.
- If unsure, say "لا يمكنني تحديد ذلك بناءً على المعلومات المتاحة".
- Do NOT be chatty. Be structured and professional.`;

interface Template {
    id: string;
    name: string;
    description: string;
    behavior_mode: 'custom' | 'structured_legal';
    system_prompt?: string;
    restriction_level?: string;
    citation_rule?: string;
    tone: string;
    is_active: boolean;
    created_at: string;
}

export const TemplateManager = () => {
    const [templates, setTemplates] = useState<Template[]>([]);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [currentTemplate, setCurrentTemplate] = useState<Partial<Template>>({
        behavior_mode: 'structured_legal',
        tone: 'professional',
        is_active: true,
        restriction_level: 'medium',
        citation_rule: 'strict'
    });

    useEffect(() => {
        fetchTemplates();
    }, []);

    const fetchTemplates = async () => {
        try {
            const { data, error } = await supabase
                .from('prompt_templates')
                .select('*')
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            setTemplates(data || []);
        } catch (error) {
            console.error('Error fetching templates:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            if (currentTemplate.id) {
                // Update
                const { error } = await supabase
                    .from('prompt_templates')
                    .update({
                        name: currentTemplate.name,
                        description: currentTemplate.description,
                        behavior_mode: currentTemplate.behavior_mode,
                        tone: currentTemplate.tone,
                        is_active: currentTemplate.is_active,
                        system_prompt: currentTemplate.system_prompt,
                        restriction_level: currentTemplate.restriction_level,
                        citation_rule: currentTemplate.citation_rule
                    })
                    .eq('id', currentTemplate.id);
                if (error) throw error;
            } else {
                // Insert
                const { error } = await supabase
                    .from('prompt_templates')
                    .insert([{
                        name: currentTemplate.name,
                        description: currentTemplate.description,
                        behavior_mode: currentTemplate.behavior_mode,
                        tone: currentTemplate.tone,
                        is_active: currentTemplate.is_active,
                        system_prompt: currentTemplate.system_prompt,
                        restriction_level: currentTemplate.restriction_level,
                        citation_rule: currentTemplate.citation_rule
                    }]);
                if (error) throw error;
            }
            
            setIsEditing(false);
            setCurrentTemplate({ behavior_mode: 'structured_legal', tone: 'professional', is_active: true, restriction_level: 'medium', citation_rule: 'strict' });
            fetchTemplates();
        } catch (error) {
            console.error('Error saving template:', error);
            alert('Failed to save template');
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this template?')) return;
        try {
            const { error } = await supabase.from('prompt_templates').delete().eq('id', id);
            if (error) throw error;
            fetchTemplates();
        } catch (error) {
            console.error('Error deleting template:', error);
        }
    };

    const toggleActive = async (template: Template) => {
        try {
            const { error } = await supabase
                .from('prompt_templates')
                .update({ is_active: !template.is_active })
                .eq('id', template.id);
            if (error) throw error;
            fetchTemplates();
        } catch (error) {
            console.error('Error toggling active:', error);
        }
    };

    if (loading) return <div>Loading templates...</div>;

    return (
        <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-slate-900">System Templates</h3>
                <Button onClick={() => { setCurrentTemplate({ behavior_mode: 'structured_legal', tone: 'professional', is_active: true }); setIsEditing(true); }}>
                    <Plus className="h-4 w-4 mr-2" /> New Template
                </Button>
            </div>

            {/* Default System Template (Read-Only) */}
            <div className="mb-6 p-4 rounded-xl border-2 border-slate-200 bg-slate-50 opacity-80">
                <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-slate-200 text-slate-600">
                            <Shield className="h-5 w-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="font-bold text-slate-700">Default System Behavior</h4>
                                <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-xs font-bold flex items-center gap-1">
                                    <Lock className="h-3 w-3" /> System Locked
                                </span>
                            </div>
                            <p className="text-sm text-slate-500">Fallback behavior when no other template is active</p>
                        </div>
                    </div>
                </div>
                <div className="mt-4">
                    <p className="text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Core Instructions (Preview)</p>
                    <pre className="bg-slate-100 p-3 rounded-lg text-xs font-mono text-slate-600 overflow-x-auto whitespace-pre-wrap border border-slate-200">
                        {DEFAULT_SYSTEM_PROMPT}
                    </pre>
                </div>
            </div>

            {isEditing && (
                <div className="mb-8 bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <h4 className="font-medium mb-4">{currentTemplate.id ? 'Edit Template' : 'Create Template'}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                            <input 
                                type="text" 
                                className="input-field w-full"
                                value={currentTemplate.name || ''}
                                onChange={e => setCurrentTemplate({...currentTemplate, name: e.target.value})}
                                placeholder="e.g. Standard Legal Assistant"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Mode</label>
                            <select 
                                className="input-field w-full"
                                value={currentTemplate.behavior_mode}
                                onChange={e => setCurrentTemplate({...currentTemplate, behavior_mode: e.target.value as any})}
                            >
                                <option value="structured_legal">Structured Legal (Recommended)</option>
                                <option value="custom">Custom Prompt</option>
                            </select>
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                            <input 
                                type="text" 
                                className="input-field w-full"
                                value={currentTemplate.description || ''}
                                onChange={e => setCurrentTemplate({...currentTemplate, description: e.target.value})}
                                placeholder="Internal description..."
                            />
                        </div>

                        {currentTemplate.behavior_mode === 'custom' && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Restriction Level</label>
                                    <select 
                                        className="input-field w-full"
                                        value={currentTemplate.restriction_level}
                                        onChange={e => setCurrentTemplate({...currentTemplate, restriction_level: e.target.value})}
                                    >
                                        <option value="light">Light</option>
                                        <option value="medium">Medium</option>
                                        <option value="strict">Strict</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Citation Rule</label>
                                    <select 
                                        className="input-field w-full"
                                        value={currentTemplate.citation_rule}
                                        onChange={e => setCurrentTemplate({...currentTemplate, citation_rule: e.target.value})}
                                    >
                                        <option value="strict">Strict (Art #)</option>
                                        <option value="loose">Loose</option>
                                        <option value="none">None</option>
                                    </select>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 mb-1">System Prompt</label>
                                    <textarea 
                                        className="input-field w-full h-32 font-mono text-sm"
                                        value={currentTemplate.system_prompt || ''}
                                        onChange={e => setCurrentTemplate({...currentTemplate, system_prompt: e.target.value})}
                                        placeholder="You are an expert legal assistant..."
                                    />
                                </div>
                            </>
                        )}
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
                        <Button onClick={handleSave}>Save Template</Button>
                    </div>
                </div>
            )}

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mode</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {templates.map((template) => (
                            <tr key={template.id}>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <button 
                                        onClick={() => toggleActive(template)}
                                        className={`px-2 py-1 rounded-full text-xs font-medium ${template.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}
                                    >
                                        {template.is_active ? 'Active' : 'Inactive'}
                                    </button>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="text-sm font-medium text-gray-900">{template.name}</div>
                                    <div className="text-sm text-gray-500">{template.description}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {template.behavior_mode}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {new Date(template.created_at).toLocaleDateString()}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button onClick={() => { setCurrentTemplate(template); setIsEditing(true); }} className="text-indigo-600 hover:text-indigo-900 mr-3">
                                        <Edit className="h-4 w-4" />
                                    </button>
                                    <button onClick={() => handleDelete(template.id)} className="text-red-600 hover:text-red-900">
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
