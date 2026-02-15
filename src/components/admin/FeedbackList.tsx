
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { ThumbsDown, MessageSquare, AlertCircle, ExternalLink, Bot } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Link } from 'react-router-dom';

interface FeedbackItem {
    id: string;
    feedback_category: string;
    feedback_comment: string;
    feedback: string;
    content: string;
    created_at: string;
    consultation: {
        id: string;
        title: string;
        prompt_config: any;
    };
}

export const FeedbackList = () => {
    const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchFeedback();
    }, []);

    const fetchFeedback = async () => {
        try {
            // Fetch messages with negative feedback
            // Join with consultations to get context
            const { data, error } = await supabase
                .from('messages')
                .select(`
                    id,
                    content,
                    feedback,
                    feedback_category,
                    feedback_comment,
                    created_at,
                    consultation:consultations(id, title, prompt_config)
                `)
                .eq('feedback', 'thumbs_down')
                .order('created_at', { ascending: false })
                .limit(50);

            if (error) throw error;
            setFeedbacks(data || []);
        } catch (err) {
            console.error('Error fetching feedback:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-8 text-center">Loading feedback...</div>;

    if (feedbacks.length === 0) {
        return (
            <div className="p-12 text-center bg-slate-50 rounded-xl border border-slate-200">
                <div className="bg-white p-4 rounded-full inline-block mb-4 shadow-sm">
                    <MessageSquare className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900">No Negative Feedback Yet</h3>
                <p className="text-slate-500 mt-2">Great job! Users haven't reported any issues.</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {feedbacks.map((item) => (
                <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                            <Badge variant="danger" className="flex items-center gap-1">
                                <ThumbsDown className="h-3 w-3" /> {item.feedback_category || 'Uncategorized'}
                            </Badge>
                            <span className="text-xs text-slate-400">
                                {new Date(item.created_at).toLocaleDateString()}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            {item.consultation?.prompt_config?.template_name && (
                                <Badge variant="secondary" className="flex items-center gap-1">
                                    <Bot className="h-3 w-3" />
                                    {item.consultation.prompt_config.template_name}
                                </Badge>
                            )}
                            <Link 
                                to={`/consultations/${item.consultation?.id}`}
                                target="_blank"
                                className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1 bg-primary-50 px-2 py-1 rounded"
                            >
                                Open Chat <ExternalLink className="h-3 w-3" />
                            </Link>
                        </div>
                    </div>

                    {/* Feedback Comment */}
                    {item.feedback_comment && (
                        <div className="mb-4 p-3 bg-red-50 text-red-800 text-sm rounded-lg border border-red-100 flex gap-2 items-start">
                            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                            <div>
                                <span className="font-bold block mb-1">User Comment:</span>
                                {item.feedback_comment}
                            </div>
                        </div>
                    )}

                    {/* AI Response Preview */}
                    <div className="mt-2">
                        <p className="text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">AI Response:</p>
                        <div className="p-3 bg-slate-50 rounded-lg text-sm text-slate-700 line-clamp-3 font-mono">
                            {item.content}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};
