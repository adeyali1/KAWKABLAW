import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../hooks/useAuthStore';
import { Save, AlertTriangle, Shield, CheckCircle } from 'lucide-react';

export default function Settings() {
  const { role } = useAuthStore();
  const [systemPrompt, setSystemPrompt] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/settings', {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch settings');
      }

      const data = await response.json();
      setSystemPrompt(data.value || 'You are a helpful legal assistant.');
    } catch (err: any) {
      console.error('Error fetching settings:', err);
      // Fallback to default if error
      setSystemPrompt('You are a helpful legal assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ value: systemPrompt })
      });

      if (!response.ok) {
        throw new Error('Failed to save settings');
      }

      alert('System settings saved successfully!');
    } catch (err: any) {
      console.error('Save error:', err);
      setError(err.message);
      alert('Failed to save settings: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
          <h2 className="text-2xl font-bold text-slate-900">User Settings</h2>
          <div className="card p-6">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Profile Information</h3>
              <p className="text-slate-500 mb-4">Manage your personal information and preferences.</p>
              
              <div className="space-y-4">
                  <div>
                      <label className="block text-sm font-medium text-slate-700">Email</label>
                      <input type="email" disabled value="user@kawkab.ai" className="input-field bg-slate-50 text-slate-500" />
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-slate-700">Full Name</label>
                      <input type="text" placeholder="John Doe" className="input-field" />
                  </div>
                  <div className="pt-4">
                      <button className="btn-primary">Update Profile</button>
                  </div>
              </div>
          </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-heading font-bold text-slate-900">System Settings</h2>
        <p className="text-slate-500 mt-1">Configure the AI behavior and system-wide parameters.</p>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">AI Persona & Instructions</h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              System Prompt (Context for AI)
            </label>
            <p className="text-sm text-slate-500 mb-2">
              This instruction is sent to the AI model with every request to define its behavior, tone, and constraints.
              Make sure to specify that the AI should only use the provided context if strictly required.
            </p>
            <textarea
              rows={8}
              className="input-field font-mono text-sm"
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="You are a helpful legal assistant..."
            />
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary"
            >
              {saving ? 'Saving...' : 'Save Configuration'}
              {!saving && <Save className="ml-2 h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      <div className="card p-6 border-l-4 border-yellow-500 bg-yellow-50/30">
        <div className="flex gap-4">
          <AlertTriangle className="h-6 w-6 text-yellow-600 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-yellow-800">Note on Data Training</h3>
            <p className="text-sm text-yellow-700 mt-1">
              Changes to the system prompt apply immediately to new messages. 
              Uploaded documents are processed in the background and used for retrieval based on vector similarity.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
