
import { useEffect, useState } from 'react';
import { Bot, Search, FileText, PenTool } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const steps = [
    { text: 'جاري تحليل الاختصاص القضائي...', icon: Bot },
    { text: 'البحث في السوابق القانونية...', icon: Search },
    { text: 'صياغة الاستشارة القانونية...', icon: FileText },
    { text: 'كتابة الرد النهائي...', icon: PenTool }
];

export const ThinkingProcess = () => {
    const [stepIndex, setStepIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setStepIndex(prev => (prev + 1) % steps.length);
        }, 2000); // Change step every 2 seconds

        return () => clearInterval(interval);
    }, []);

    const CurrentIcon = steps[stepIndex].icon;

    return (
        <div className="flex items-center gap-3 p-3 bg-slate-50/50 rounded-lg max-w-sm" dir="rtl">
            <div className="relative h-5 w-5 flex items-center justify-center">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={stepIndex}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.2 }}
                    >
                        <CurrentIcon className="h-5 w-5 text-primary-600" />
                    </motion.div>
                </AnimatePresence>
            </div>
            
            <div className="flex-1 overflow-hidden h-5 relative">
                <AnimatePresence mode="wait">
                    <motion.span
                        key={stepIndex}
                        initial={{ y: 15, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -15, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="text-sm font-medium text-slate-600 absolute w-full text-right"
                    >
                        {steps[stepIndex].text}
                    </motion.span>
                </AnimatePresence>
            </div>
            
            {/* Pulsing Dots */}
            <div className="flex gap-1">
                <motion.div 
                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }} 
                    transition={{ repeat: Infinity, duration: 1 }} 
                    className="h-1.5 w-1.5 bg-primary-400 rounded-full" 
                />
                <motion.div 
                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }} 
                    transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} 
                    className="h-1.5 w-1.5 bg-primary-400 rounded-full" 
                />
                <motion.div 
                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }} 
                    transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} 
                    className="h-1.5 w-1.5 bg-primary-400 rounded-full" 
                />
            </div>
        </div>
    );
};
