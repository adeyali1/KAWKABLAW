import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Send, Paperclip, Plus, MessageSquare, Menu, X, Bot, User, FileText, Download } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../hooks/useAuthStore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import ReactMarkdown from 'react-markdown';

interface Message {
  id: string;
  content: string;
  sender_type: 'user' | 'ai' | 'system';
  created_at: string;
  ai_context?: any;
}

interface Consultation {
  id: string;
  title: string;
  created_at: string;
}

export const Chat: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isCreatingChat, setIsCreatingChat] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (user) {
      fetchConsultations();
    }
  }, [user]);

  useEffect(() => {
    if (id) {
      fetchMessages(id);
      const subscription = supabase
        .channel(`consultation:${id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `consultation_id=eq.${id}`,
          },
          (payload) => {
            setMessages((prev) => [...prev, payload.new as Message]);
          }
        )
        .subscribe();

      return () => {
        subscription.unsubscribe();
      };
    } else {
        setMessages([]);
    }
  }, [id]);

  const fetchConsultations = async () => {
    const { data, error } = await supabase
      .from('consultations')
      .select('id, title, created_at')
      .order('created_at', { ascending: false });

    if (error) console.error('Error fetching consultations:', error);
    else setConsultations(data || []);
  };

  const fetchMessages = async (consultationId: string) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('consultation_id', consultationId)
      .order('created_at', { ascending: true });

    if (error) console.error('Error fetching messages:', error);
    else setMessages(data || []);
  };

  const createNewChat = async () => {
    setIsCreatingChat(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      const response = await fetch('/api/consultations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: 'New Consultation',
          description: 'New Chat Session',
          category: 'General',
          urgency: 'medium'
        }),
      });

      const data = await response.json();
      if (data.success) {
        await fetchConsultations();
        navigate(`/chat/${data.consultation.id}`);
        setIsSidebarOpen(false);
      }
    } catch (error) {
      console.error('Error creating chat:', error);
    } finally {
        setIsCreatingChat(false);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !id) return;

    const content = newMessage;
    setNewMessage('');
    setIsLoading(true);

    // Optimistically add user message
    // setMessages((prev) => [...prev, {
    //     id: 'temp-' + Date.now(),
    //     content,
    //     sender_type: 'user',
    //     created_at: new Date().toISOString()
    // }]);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      await fetch(`/api/consultations/${id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content }),
      });
      
      // No need to manually add message as subscription handles it
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-64px)] bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-30 w-80 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0`}>
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-heading font-semibold text-primary-900">History</h2>
            <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-gray-500">
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="p-4">
            <Button onClick={createNewChat} className="w-full justify-start" leftIcon={<Plus className="w-5 h-5" />} disabled={isCreatingChat}>
              New Consultation
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2">
            {consultations.map((chat) => (
              <button
                key={chat.id}
                onClick={() => {
                  navigate(`/chat/${chat.id}`);
                  setIsSidebarOpen(false);
                }}
                className={`w-full text-left p-3 rounded-lg flex items-start gap-3 transition-colors ${
                  id === chat.id ? 'bg-primary-50 text-primary-900 border border-primary-100' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <MessageSquare className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <div className="overflow-hidden">
                  <p className="font-medium truncate">{chat.title}</p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(chat.created_at).toLocaleDateString()}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col w-full h-full relative">
        {/* Mobile Header */}
        <div className="md:hidden p-4 bg-white border-b border-gray-200 flex items-center gap-3">
          <button onClick={() => setIsSidebarOpen(true)} className="text-gray-500">
            <Menu className="w-6 h-6" />
          </button>
          <span className="font-heading font-semibold text-primary-900">Kawkab AI</span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
            {!id ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-60">
                    <div className="bg-primary-100 p-6 rounded-full mb-6">
                        <Bot className="w-16 h-16 text-primary-600" />
                    </div>
                    <h2 className="text-2xl font-heading font-bold text-primary-900 mb-2">Welcome to Kawkab AI</h2>
                    <p className="text-gray-600 max-w-md">
                        Start a new consultation to get legal advice, analyze documents, or draft contracts.
                    </p>
                    <Button onClick={createNewChat} className="mt-6" variant="outline" disabled={isCreatingChat}>Start New Chat</Button>
                </div>
            ) : (
                <>
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex gap-4 ${msg.sender_type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                        msg.sender_type === 'user' ? 'bg-primary-900 text-white' : 'bg-accent-500 text-white'
                      }`}>
                        {msg.sender_type === 'user' ? <User className="w-6 h-6" /> : <Bot className="w-6 h-6" />}
                      </div>
                      
                      <div className={`flex flex-col max-w-[80%] ${msg.sender_type === 'user' ? 'items-end' : 'items-start'}`}>
                        <div className={`p-4 rounded-2xl shadow-sm ${
                          msg.sender_type === 'user' 
                            ? 'bg-primary-900 text-white rounded-tr-none' 
                            : 'bg-white border border-gray-200 rounded-tl-none'
                        }`}>
                          <div className={`prose prose-sm max-w-none ${msg.sender_type === 'user' ? 'prose-invert' : ''}`}>
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          </div>
                        </div>
                        
                        {msg.ai_context?.citation_metadata && msg.ai_context.citation_metadata.length > 0 && (
                            <div className="mt-2 text-xs text-gray-500 bg-white border border-gray-200 rounded-lg p-2 max-w-full">
                                <p className="font-semibold mb-1">Sources:</p>
                                <ul className="list-disc pl-4 space-y-1">
                                    {msg.ai_context.citation_metadata.map((cite: any, idx: number) => (
                                        <li key={idx}>{cite.name} {cite.article && `- Article ${cite.article}`}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        <span className="text-xs text-gray-400 mt-1">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </>
            )}
        </div>

        {/* Input Area */}
        {id && (
            <div className="p-4 bg-white border-t border-gray-200">
            <form onSubmit={sendMessage} className="max-w-4xl mx-auto relative flex items-center gap-2">
                <button
                type="button"
                className="p-2 text-gray-400 hover:text-primary-600 transition-colors rounded-full hover:bg-gray-100"
                title="Upload Document"
                >
                <Paperclip className="w-5 h-5" />
                </button>
                
                <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your legal question..."
                className="flex-1 py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white transition-all"
                disabled={isLoading}
                />
                
                <Button
                type="submit"
                variant="primary"
                className="rounded-xl px-4"
                disabled={isLoading || !newMessage.trim()}
                isLoading={isLoading}
                >
                <Send className="w-5 h-5" />
                </Button>
            </form>
            <p className="text-center text-xs text-gray-400 mt-2">
                Kawkab AI can make mistakes. Please verify important legal information.
            </p>
            </div>
        )}
      </div>
    </div>
  );
};
