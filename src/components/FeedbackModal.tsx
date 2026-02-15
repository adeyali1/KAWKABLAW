
import { useState } from 'react';
import { ThumbsDown } from 'lucide-react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';

interface FeedbackModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (category: string, comment: string) => void;
}

export const FeedbackModal = ({ isOpen, onClose, onSubmit }: FeedbackModalProps) => {
    const [category, setCategory] = useState('Generic');
    const [comment, setComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        setIsSubmitting(true);
        await onSubmit(category, comment);
        setIsSubmitting(false);
        onClose();
    };

    return (
        <Modal 
            isOpen={isOpen} 
            onClose={onClose} 
            title="Help us improve"
            className="max-w-md"
        >
            <div className="space-y-4">
                <p className="text-sm text-slate-600">
                    We're sorry the answer wasn't helpful. Please tell us why so we can fix it.
                </p>

                <Select
                    label="What was the issue?"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    options={[
                        { value: 'Generic', label: 'Too Generic / Vague' },
                        { value: 'Inaccurate', label: 'Legally Inaccurate' },
                        { value: 'Jurisdiction', label: 'Wrong Jurisdiction' },
                        { value: 'Hallucination', label: 'Made up information' },
                        { value: 'Format', label: 'Bad Formatting' },
                        { value: 'Other', label: 'Other' }
                    ]}
                />

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                        Additional Details (Optional)
                    </label>
                    <textarea
                        className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                        rows={3}
                        placeholder="e.g. The article number cited does not exist in UAE law..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                    />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button onClick={handleSubmit} isLoading={isSubmitting}>Submit Feedback</Button>
                </div>
            </div>
        </Modal>
    );
};
