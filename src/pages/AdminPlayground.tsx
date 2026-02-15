
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../hooks/useAuthStore';
import { Shield, Play, Settings2, FileText, Send, Bot, User, Code } from 'lucide-react';

export default function AdminPlayground() {
  const { role } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  
  // Debug Data
  const [lastResult, setLastResult] = useState<any>(null);

  // Configuration
  const [config, setConfig] = useState({
    restriction_level: 'medium',
    citation_rule: 'strict',
    answer_style: 'professional'
  });

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || loading) return;

    const content = newMessage.trim();
    setNewMessage('');
    setLoading(true);

    // Add User Message
    const userMsg = { role: 'user', content, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/admin/chat/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          message: content,
          prompt_config: config
        })
      });

      if (!response.ok) throw new Error('Test chat failed');

      const data = await response.json();
      setLastResult(data);

      // Add Bot Message
      const botMsg = { 
          role: 'assistant', 
          content: data.content, 
          created_at: new Date().toISOString(),
          citation_metadata: data.citation_metadata
      };
      setMessages(prev => [...prev, botMsg]);

    } catch (error) {
      console.error('Test error:', error);
      alert('Test failed');
    } finally {
      setLoading(false);
    }
  };

  if (role !== 'admin') return <div>Access Denied</div>;

  return (
    <div className="h-[calc(100vh-6rem)] grid grid-cols-12 gap-6">
      
      {/* Left Panel: Chat Interface (7 cols) */}
      <div className="col-span-7 flex flex-col bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        <div className="bg-slate-50 px-4 py-3 border-b border-gray-200 flex justify-between items-center">
            <h3 className="font-bold text-slate-700 flex items-center">
                <Bot className="h-5 w-5 mr-2 text-primary-600" />
                Test Chat
            </h3>
            <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full border border-orange-200">
                Playground Mode
            </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
            {messages.map((msg, idx) => (
                <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${
                        msg.role === 'user' ? 'bg-slate-200' : 'bg-primary-100'
                    }`}>
                        {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>
                    <div className={`p-3 rounded-lg max-w-[85%] text-sm ${
                        msg.role === 'user' ? 'bg-slate-800 text-white' : 'bg-white border border-gray-200 text-slate-800'
                    }`}>
                        <div className="whitespace-pre-wrap">{msg.content}</div>
                        {msg.citation_metadata?.length > 0 && (
                             <div className="mt-2 pt-2 border-t border-gray-100 text-xs text-slate-500">
                                <strong>Citations:</strong> {msg.citation_metadata.map((c: any) => c.name || c.article).join(', ')}
                             </div>
                        )}
                    </div>
                </div>
            ))}
        </div>

        <div className="p-3 border-t border-gray-200 bg-white">
            <form onSubmit={handleSendMessage} className="flex gap-2">
                <input 
                    className="input-field py-2"
                    placeholder="Test a legal query..."
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    disabled={loading}
                />
                <button type="submit" className="btn-primary px-4" disabled={loading}>
                    {loading ? '...' : <Send className="h-4 w-4" />}
                </button>
            </form>
        </div>
      </div>

      {/* Right Panel: Controls & Debug (5 cols) */}
      <div className="col-span-5 space-y-4 overflow-y-auto pr-1">
        
        {/* Configuration */}
        <div className="card p-4">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center">
                <Settings2 className="h-4 w-4 mr-2" /> Configuration
            </h3>
            <div className="space-y-3">
                <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase">Restriction Level</label>
                    <select 
                        className="input-field mt-1 text-sm py-1"
                        value={config.restriction_level}
                        onChange={e => setConfig({...config, restriction_level: e.target.value})}
                    >
                        <option value="light">Light (Helpful)</option>
                        <option value="medium">Medium (Balanced)</option>
                        <option value="strict">Strict (No Hallucinations)</option>
                    </select>
                </div>
                <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase">Citation Rules</label>
                    <select 
                        className="input-field mt-1 text-sm py-1"
                        value={config.citation_rule}
                        onChange={e => setConfig({...config, citation_rule: e.target.value})}
                    >
                        <option value="strict">Strict (Art # Required)</option>
                        <option value="loose">Loose (General Ref)</option>
                        <option value="none">None</option>
                    </select>
                </div>
                <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase">Answer Style</label>
                    <select 
                        className="input-field mt-1 text-sm py-1"
                        value={config.answer_style}
                        onChange={e => setConfig({...config, answer_style: e.target.value})}
                    >
                        <option value="professional">Professional</option>
                        <option value="concise">Concise</option>
                        <option value="detailed">Detailed Analysis</option>
                    </select>
                </div>
            </div>
        </div>

        {/* Debug Info */}
        {lastResult && (
            <div className="space-y-4">
                <div className="card p-4">
                    <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center">
                        <FileText className="h-4 w-4 mr-2" /> Retrieved Context
                    </h3>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {lastResult.citation_metadata?.map((cite: any, i: number) => (
                            <div key={i} className="text-xs p-2 bg-slate-50 border border-slate-100 rounded">
                                <div className="font-semibold text-primary-700 flex justify-between">
                                    <span>{cite.article ? `Art. ${cite.article}` : 'Doc'}</span>
                                    <span>{Math.round(cite.similarity * 100)}% Match</span>
                                </div>
                                <div className="text-slate-500 truncate mt-1">{cite.name}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="card p-4">
                    <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center">
                        <Code className="h-4 w-4 mr-2" /> System Prompt Used
                    </h3>
                    <pre className="text-[10px] bg-slate-900 text-slate-300 p-2 rounded overflow-x-auto whitespace-pre-wrap max-h-40">
                        {lastResult.prompt_used}
                    </pre>
                </div>
            </div>
        )}

      </div>
    </div>
  );
}
