
import { useEffect, useState } from 'react';
import { useAuthStore } from '../hooks/useAuthStore';
import { Shield, CreditCard, Check, Star } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function Subscription() {
  const { user, role } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [currentPlan, setCurrentPlan] = useState('free');
  
  // Dummy Plans
  const plans = [
    {
      id: 'free',
      name: 'Free Plan',
      price: '$0',
      period: '/month',
      features: ['5 Consultations per day', 'Basic Legal Documents', 'Standard Support'],
      cta: 'Current Plan',
      active: true
    },
    {
      id: 'pro',
      name: 'Pro Plan',
      price: '$29',
      period: '/month',
      features: ['Unlimited Consultations', 'Advanced Document Analysis', 'Priority Support', 'Access to Premium Templates'],
      cta: 'Upgrade to Pro',
      active: false
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      price: 'Custom',
      period: '',
      features: ['Custom AI Training', 'API Access', 'Dedicated Account Manager', 'SLA Support'],
      cta: 'Contact Sales',
      active: false
    }
  ];

  useEffect(() => {
    // Simulate fetching subscription status
    setTimeout(() => setLoading(false), 500);
  }, []);

  const handleUpgrade = (planId: string) => {
    alert(`Upgrade to ${planId} initiated! (Payment gateway integration would go here)`);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 px-4">
      <div className="text-center max-w-2xl mx-auto">
        <h2 className="text-3xl font-heading font-bold text-slate-900">Subscription Plans</h2>
        <p className="text-slate-500 mt-2 text-lg">Choose the plan that fits your legal needs. Upgrade anytime.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => (
          <div 
            key={plan.id} 
            className={`relative rounded-2xl p-8 shadow-lg border-2 transition-all duration-300 hover:-translate-y-1 ${
              plan.active 
                ? 'bg-white border-primary-500 ring-4 ring-primary-50' 
                : 'bg-white border-gray-100 hover:border-primary-200'
            }`}
          >
            {plan.active && (
              <div className="absolute top-0 right-0 -mt-3 mr-4 bg-primary-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">
                Active
              </div>
            )}
            
            <div className="mb-6">
              <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-slate-900">{plan.price}</span>
                <span className="text-slate-500 font-medium">{plan.period}</span>
              </div>
            </div>

            <ul className="space-y-4 mb-8">
              {plan.features.map((feature, idx) => (
                <li key={idx} className="flex items-start">
                  <Check className="h-5 w-5 text-green-500 flex-shrink-0 mr-3" />
                  <span className="text-slate-600 text-sm">{feature}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => !plan.active && handleUpgrade(plan.id)}
              disabled={plan.active}
              className={`w-full py-3 px-4 rounded-xl font-bold transition-colors ${
                plan.active
                  ? 'bg-slate-100 text-slate-400 cursor-default'
                  : plan.id === 'pro' 
                    ? 'bg-primary-600 text-white hover:bg-primary-700 shadow-md hover:shadow-lg'
                    : 'bg-white text-primary-700 border border-primary-200 hover:bg-primary-50'
              }`}
            >
              {plan.cta}
            </button>
          </div>
        ))}
      </div>

      <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200 mt-12 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="bg-primary-100 p-3 rounded-full">
            <Shield className="h-8 w-8 text-primary-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Enterprise Security</h3>
            <p className="text-slate-500">We adhere to strict data privacy and security standards for all plans.</p>
          </div>
        </div>
        <button className="text-primary-700 font-bold hover:underline">
          Read Security Policy
        </button>
      </div>
    </div>
  );
}
