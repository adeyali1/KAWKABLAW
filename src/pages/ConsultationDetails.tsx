
import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../hooks/useAuthStore';
import { ArrowRight, Send, Bot, User, AlertTriangle, ThumbsUp, ThumbsDown, FileText, Star, Sparkles, Settings, MoreHorizontal } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Button } from '../components/ui/Button';
import { ThinkingProcess } from '../components/ThinkingProcess';
import { FeedbackModal } from '../components/FeedbackModal';

// Typing Indicator Component
const TypingIndicator = () => (
  <div className="flex items-center gap-1 px-2 py-1">
    <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
    <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
    <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce"></div>
  </div>
);

// Helper to strip <reasoning> and <suggestions> tags
const cleanAIResponse = (text: string) => {
    if (!text) return '';

    // 1. Try to extract content inside <answer>...</answer>
    const answerMatch = text.match(/<answer>([\s\S]*?)<\/answer>/i);
    if (answerMatch) {
        return answerMatch[1].trim();
    }

    // 2. If we have <answer> start tag but no end tag (streaming answer)
    const answerStart = text.indexOf('<answer>');
    if (answerStart !== -1) {
        return text.substring(answerStart + 8).trim(); // Show partial answer
    }

    // 3. If text is purely reasoning (starts with tag), hide it
    if (text.trim().startsWith('<reasoning>')) {
         // Check if we have passed the closing tag
         const endReasoning = text.indexOf('</reasoning>');
         if (endReasoning !== -1) {
             return text.substring(endReasoning + 12).trim();
         }
         return ''; // Still in reasoning phase
    }

    // 4. Fallback: Strip tags if present, otherwise return raw text
    // This fixes the issue where "plain text" responses were being hidden
    let cleaned = text
        .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '')
        .replace(/<suggestions>[\s\S]*?<\/suggestions>/gi, '')
        .trim();
        
    return cleaned || text; // Return raw text if cleaning results in empty string (e.g. slight mismatch)
};

// Helper to extract suggestions
const extractSuggestions = (text: string): string[] => {
    const match = text.match(/<suggestions>([\s\S]*?)<\/suggestions>/i);
    if (!match) return [];
    try {
        const jsonStr = match[1].trim();
        // Handle potential markdown code blocks if AI adds them
        const cleanJson = jsonStr.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleanJson);
    } catch (e) {
        return [];
    }
};

export default function ConsultationDetails() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const [consultation, setConsultation] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Streaming State
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamContent, setStreamContent] = useState('');

  // Feedback State
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);

  // File Upload State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchConsultation();
  }, [id]);

  useEffect(() => {
    // Only auto-scroll when a new message is added or we start streaming
    // We removed 'streamContent' from deps to stop scrolling on every token
    if (isStreaming || messages.length > 0) {
      scrollToBottom();
    }
  }, [messages.length, isStreaming]);

  // Setup SSE Connection if processing
  useEffect(() => {
    if (!id) return;
  }, [id]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConsultation = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(`/api/consultations/${id}`, {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`
        }
      });

      if (!response.ok) {
        if (response.status === 404) throw new Error('الاستشارة غير موجودة');
        throw new Error('فشل جلب الاستشارة');
      }

      const data = await response.json();
      setConsultation(data.consultation);
      
      if (data.consultation.messages) {
        setMessages(data.consultation.messages);
      }
      
      setLoading(false);
    } catch (err: any) {
      console.error('Error:', err);
      setError(err.message);
      setLoading(false);
    }
  };

  const connectToStream = async (query: string) => {
      setIsStreaming(true);
      setStreamContent('');
      
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
          console.error('No session token available for stream');
          setIsStreaming(false);
          return;
      }

      const eventSource = new EventSource(`/api/consultations/${id}/stream?query=${encodeURIComponent(query)}&token=${encodeURIComponent(session.access_token)}`);
      
      eventSource.onmessage = (event) => {
          // Default handler
      };

      eventSource.addEventListener('token', (event: any) => {
          try {
              const data = JSON.parse(event.data);
              setStreamContent(prev => prev + data.content);
          } catch (e) {
              console.error('Parse error', e);
          }
      });

      eventSource.addEventListener('done', () => {
          eventSource.close();
          setIsStreaming(false);
          // Refresh full history to get the finalized message with citations
          fetchConsultation();
          setStreamContent('');
      });

      eventSource.addEventListener('error', (e) => {
          console.error('Stream error', e);
          eventSource.close();
          setIsStreaming(false);
      });
      
      return () => eventSource.close();
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    try {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('type', 'user_document');
        
        const { data: { session } } = await supabase.auth.getSession();
        
        // Use the existing documents endpoint (we need to ensure it supports user uploads)
        // Or create a message attachment. For now, let's assume we upload to documents and link it.
        // Actually, the PRD implies dragging into chat.
        
        // 1. Upload File
        const response = await fetch('/api/documents/upload', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${session?.access_token}`
            },
            body: formData
        });

        if (!response.ok) throw new Error('Upload failed');
        
        const docData = await response.json();
        
        // 2. Send Message with Attachment
        await handleSendMessage(undefined, `[Attached Document: ${selectedFile.name}]`);
        
        setShowUploadModal(false);
        setSelectedFile(null);
        alert('Document uploaded and sent to AI context.');
        
    } catch (error) {
        console.error('Upload error:', error);
        alert('Failed to upload document');
    } finally {
        setUploading(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent, overrideContent?: string) => {
    if (e) e.preventDefault();
    const content = overrideContent || newMessage.trim();
    
    if (!content || sending || isStreaming) return;

    if (!overrideContent) setNewMessage('');
    setSending(true);

    try {
      // Optimistic update for User Message
      const tempMessage = {
        id: 'temp-' + Date.now(),
        role: 'user',
        content: content,
        created_at: new Date().toISOString()
      };
      setMessages(prev => [...prev, tempMessage]);

      // Start Streaming immediately
      connectToStream(content);
      
      setSending(false);

    } catch (err: any) {
      console.error('Send error:', err);
      alert('فشل إرسال الرسالة');
      setSending(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
      setNewMessage(suggestion);
      // Wait for state update then send (or just call send with val directly)
      // Since handleSendMessage uses state, we need to bypass it or set state and trigger.
      // Better approach: Refactor handleSendMessage to accept content arg, but for now:
      
      // Manually trigger logic to ensure immediate send
      if (sending || isStreaming) return;
      
      const content = suggestion;
      setNewMessage(''); // Clear input
      setSending(true);

      // Optimistic update
      const tempMessage = {
        id: 'temp-' + Date.now(),
        role: 'user',
        content: content,
        created_at: new Date().toISOString()
      };
      setMessages(prev => [...prev, tempMessage]);

      connectToStream(content);
      setSending(false);
  };

  const handleFeedback = async (messageId: string, feedback: 'thumbs_up' | 'thumbs_down') => {
    if (feedback === 'thumbs_down') {
        setSelectedMessageId(messageId);
        setShowFeedbackModal(true);
        return;
    }

    // Direct submit for thumbs up
    submitFeedback(messageId, feedback);
  };

  const submitFeedback = async (messageId: string, feedback: string, category?: string, comment?: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(`/api/messages/${messageId}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ feedback, category, comment })
      });

      if (!response.ok) throw new Error('Failed to submit feedback');

      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, feedback, feedback_category: category, feedback_comment: comment } : msg
      ));

    } catch (err) {
      console.error('Feedback error:', err);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-50 border-green-200';
      case 'processing': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'failed': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    }
  };

  // Adaptive Suggestions Logic
  const getSuggestions = () => {
      // 1. Dynamic Suggestions from AI Response
      if (messages.length > 0) {
          const lastMsg = messages[messages.length - 1];
          if (lastMsg.role === 'assistant') {
              const dynamicSuggestions = extractSuggestions(lastMsg.content);
              if (dynamicSuggestions && dynamicSuggestions.length > 0) {
                  return dynamicSuggestions;
              }
          }
      }

      // 2. Default suggestions if no messages
      if (messages.length === 0) {
          return [
              'ما هي حقوقي في حال الفصل التعسفي؟',
              'اشرح المادة 55 من قانون العمل',
              'كيف يتم احتساب مكافأة نهاية الخدمة؟',
              'صغ لي خطاب مطالبة بالأجور'
          ];
      }

      const lastMsg = messages[messages.length - 1];
      
      // 3. Fallback Heuristics
      // If last message was negative feedback
      if (lastMsg.role === 'assistant' && lastMsg.feedback === 'thumbs_down') {
          if (lastMsg.feedback_category === 'Generic') {
              return ['هل يمكنك أن تكون أكثر تحديداً؟', 'أعطني خطوات عملية', 'ما هي الاستثناءات؟'];
          }
          if (lastMsg.feedback_category === 'Jurisdiction') {
              return ['أنا في الإمارات ولست في الأردن', 'هل ينطبق هذا على المناطق الحرة؟', 'ماذا عن النظام السعودي؟'];
          }
      }

      // If we are in "Intake Phase" (AI asked a question)
      if (lastMsg.role === 'assistant' && lastMsg.content.includes('?')) {
          // Check keywords to guess intent
          if (lastMsg.content.toLowerCase().includes('jurisdiction') || lastMsg.content.includes('دولة') || lastMsg.content.includes('مكان')) {
              return ['أنا في الأردن', 'أنا في الإمارات', 'أنا في السعودية'];
          }
          if (lastMsg.content.toLowerCase().includes('date') || lastMsg.content.includes('تاريخ') || lastMsg.content.includes('متى')) {
              return ['حدث ذلك اليوم', 'الأسبوع الماضي', 'منذ شهر'];
          }
      }

      // Generic follow-ups
      return [
          'ما هي الخطوة التالية؟',
          'هل هناك مخاطر قانونية؟',
          'هل يمكنك صياغة رد رسمي؟'
      ];
  };

  if (loading && !consultation) return (
    <div className="flex justify-center items-center min-h-[50vh]">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
    </div>
  );

  if (error) return (
    <div className="text-center py-12">
      <div className="bg-red-50 p-4 rounded-full inline-block mb-4">
        <AlertTriangle className="h-8 w-8 text-red-500" />
      </div>
      <h3 className="text-lg font-medium text-slate-900">خطأ في تحميل المحادثة</h3>
      <p className="text-slate-500 mt-2">{error}</p>
      <Link to="/dashboard" className="text-primary-600 hover:underline mt-6 inline-flex">
        العودة للرئيسية
      </Link>
    </div>
  );

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center">
            <Link to="/dashboard" className="text-slate-400 hover:text-slate-600 ml-3">
                <ArrowRight className="h-5 w-5" />
            </Link>
            
            <div className="flex items-center space-x-2 space-x-reverse text-sm font-medium text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <div className="flex flex-col items-start">
                    <span className="text-xs text-slate-400 font-normal">السياق</span>
                    <span className="flex items-center gap-2">
                        <span>الأردن • {consultation?.category || 'عام'}</span>
                        {consultation?.prompt_config?.template_name && (
                           <span className="bg-primary-100 text-primary-700 px-2 py-0.5 rounded-md text-xs">
                             {consultation.prompt_config.template_name}
                           </span>
                        )}
                    </span>
                </div>
            </div>
        </div>
        
        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(consultation?.status || '')}`}>
          {consultation?.status === 'pending' ? 'قيد الانتظار' : 
           consultation?.status === 'processing' ? 'قيد المعالجة' : 
           consultation?.status === 'completed' ? 'مكتملة' : consultation?.status}
        </span>
      </div>

      {/* Chat Area */}
      <div className="flex-1 bg-white rounded-b-lg shadow-sm overflow-hidden flex flex-col relative">
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
          {messages.length === 0 && !isStreaming && (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8">
                <Bot className="h-16 w-16 mb-4 text-primary-200" />
                <h3 className="text-xl font-bold text-slate-700 mb-2">مرحباً بك في المستشار القانوني الذكي</h3>
                <p className="max-w-md text-center mb-8">
                    للحصول على أدق استشارة قانونية، يرجى كتابة سؤالك بوضوح.
                </p>
            </div>
          )}
          
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            if (msg.role === 'system') return null;

            return (
              <div key={msg.id} className={`flex gap-4 ${isUser ? '' : 'flex-row-reverse'}`}>
                <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${
                  isUser ? 'bg-slate-200' : 'bg-primary-100 border border-primary-200'
                }`}>
                  {isUser ? <User className="h-5 w-5 text-slate-500" /> : <Bot className="h-5 w-5 text-primary-600" />}
                </div>
                
                <div className={`flex flex-col max-w-[80%] ${isUser ? 'items-start' : 'items-end'}`}>
                  <div className={`flex items-baseline gap-2 mb-1 ${isUser ? '' : 'flex-row-reverse'}`}>
                    <span className="text-sm font-bold text-slate-900">
                      {isUser ? 'أنت' : 'المستشار الذكي'}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  
                  <div className={`prose prose-sm max-w-none p-4 rounded-2xl shadow-sm ${
                    isUser 
                      ? 'bg-slate-800 text-white rounded-tr-none' 
                      : 'bg-white border border-gray-100 text-slate-700 rounded-tl-none'
                  }`}>
                    {/* CLEANED RESPONSE DISPLAY */}
                    <div className="text-right" dir="rtl">
                      <ReactMarkdown>{cleanAIResponse(msg.content)}</ReactMarkdown>
                    </div>

                    {!isUser && msg.citation_metadata && msg.citation_metadata.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-gray-100">
                        <p className="text-xs font-bold text-slate-500 mb-2 flex items-center">
                          <FileText className="h-3 w-3 ml-1" /> المصادر:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {msg.citation_metadata.map((cite: any, idx: number) => (
                            <div key={idx} className="flex items-center text-xs bg-slate-50 text-slate-600 px-2 py-1 rounded border border-slate-200" title={`Similarity: ${Math.round(cite.similarity * 100)}%`}>
                              <span className="truncate max-w-[150px]">{cite.name}</span>
                              {cite.article && <span className="mr-1 font-mono text-primary-600">مادة {cite.article}</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {!isUser && (
                    <div className="flex gap-2 mt-1 justify-end px-1">
                      <button 
                        onClick={() => handleFeedback(msg.id, 'thumbs_up')}
                        className={`p-1.5 rounded-full hover:bg-slate-100 transition-colors ${msg.feedback === 'thumbs_up' ? 'text-green-600 bg-green-50' : 'text-slate-400'}`}
                      >
                        <ThumbsUp className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => handleFeedback(msg.id, 'thumbs_down')}
                        className={`p-1.5 rounded-full hover:bg-slate-100 transition-colors ${msg.feedback === 'thumbs_down' ? 'text-red-600 bg-red-50' : 'text-slate-400'}`}
                      >
                        <ThumbsDown className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          
          {/* Streaming Message */}
          {isStreaming && (
            <div className="flex gap-4 flex-row-reverse">
              <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary-100 border border-primary-200 flex items-center justify-center">
                <Bot className="h-5 w-5 text-primary-600" />
              </div>
              <div className="flex flex-col max-w-[80%] items-end">
                  <div className="flex items-baseline gap-2 mb-1 flex-row-reverse">
              <span className="text-sm font-bold text-slate-900">المستشار الذكي</span>
              <span className="text-xs text-primary-600"><TypingIndicator /></span>
            </div>
            
            {/* Multi-Stage Thinking Indicator */}
            {!cleanAIResponse(streamContent) && <ThinkingProcess />}

                  {cleanAIResponse(streamContent) && (
                    <div className="prose prose-sm max-w-none p-4 rounded-2xl shadow-sm bg-white border border-gray-100 text-slate-700 rounded-tl-none">
                        <div className="text-right" dir="rtl">
                            {/* CLEANED STREAM DISPLAY */}
                            <ReactMarkdown>{cleanAIResponse(streamContent)}</ReactMarkdown>
                            <span className="inline-block w-2 h-4 mr-1 bg-primary-500 animate-pulse align-middle"></span>
                        </div>
                    </div>
                  )}
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Smart Suggestions */}
        <div className="bg-slate-50 border-t border-gray-100 px-4 py-4">
            <div className="flex items-center gap-2 mb-3 px-1">
                <Sparkles className="h-4 w-4 text-primary-600" />
                <span className="text-xs font-bold text-primary-700 uppercase tracking-wider">أسئلة مقترحة</span>
            </div>
            <div className="flex flex-wrap gap-2">
                {getSuggestions().map((suggestion, idx) => (
                    <button
                        key={idx}
                        onClick={() => handleSuggestionClick(suggestion)}
                        className="text-right px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 hover:bg-primary-50 hover:text-primary-700 hover:border-primary-200 transition-all shadow-sm hover:shadow-md active:scale-95"
                    >
                        {suggestion}
                    </button>
                ))}
            </div>
        </div>

        <div className="p-4 bg-white border-t border-gray-200">
          <form onSubmit={(e) => handleSendMessage(e)} className="flex gap-4">
            <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="p-2 text-slate-400 hover:text-primary-600 hover:bg-slate-50 rounded-lg transition-colors"
                title="Upload Document"
            >
                <FileText className="h-5 w-5" />
            </button>
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="اكتب سؤالك القانوني هنا..."
              className="flex-1 input-field"
              disabled={sending || isStreaming}
            />
            <Button 
              type="submit" 
              disabled={sending || isStreaming || !newMessage.trim()}
              isLoading={sending}
            >
              {!sending && <Send className="h-5 w-5 transform rotate-180" />}
            </Button>
          </form>
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Upload Document</h3>
                <form onSubmit={handleFileUpload} className="space-y-4">
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:bg-slate-50 transition-colors relative">
                        <input
                            type="file"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                            accept=".pdf,.docx,.txt"
                        />
                        {selectedFile ? (
                            <div className="text-primary-600 font-medium truncate">{selectedFile.name}</div>
                        ) : (
                            <div className="text-slate-500 text-sm">Click to select PDF or DOCX</div>
                        )}
                    </div>
                    <div className="flex justify-end gap-2">
                        <button 
                            type="button" 
                            onClick={() => setShowUploadModal(false)}
                            className="px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                        >
                            Cancel
                        </button>
                        <Button type="submit" isLoading={uploading} disabled={!selectedFile}>
                            Upload
                        </Button>
                    </div>
                </form>
            </div>
        </div>
      )}

      <FeedbackModal 
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        onSubmit={(category, comment) => {
            if (selectedMessageId) {
                submitFeedback(selectedMessageId, 'thumbs_down', category, comment);
            }
        }}
      />
    </div>
  );
}
