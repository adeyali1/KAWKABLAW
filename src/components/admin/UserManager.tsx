
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';
import { User, Shield, AlertTriangle, CheckCircle, Search, Mail, Ban, Unlock, Plus, X, Lock, Check } from 'lucide-react';
import { Badge } from '../ui/Badge';

interface UserProfile {
  id: string;
  email: string;
  name: string; // Changed from full_name to match DB schema
  role: 'user' | 'admin';
  created_at: string;
  is_active: boolean; // Changed from is_banned to match DB schema
}

export const UserManager = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // New User Form State
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'client'
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      // Fetch users from API endpoint to ensure RLS compliance via server-side admin client
      // The direct Supabase call in frontend might fail if RLS policy for 'select *' is restricted
      // Adding keepalive: true to prevent premature abortion in some browser contexts
      const response = await fetch('/api/users', {
        headers: {
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        keepalive: true
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch users: ${response.status} ${response.statusText} - ${errorText}`);
      }
      
      const data = await response.json();
      setUsers(data || []);
    } catch (err: any) {
      console.error('Error fetching users:', err);
      setError(`Failed to load users: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleUserRole = async (userId: string, currentRole: string) => {
    if (!confirm(`Are you sure you want to change this user's role?`)) return;
    
    try {
      const newRole = currentRole === 'admin' ? 'client' : 'admin';
      
      // Use API endpoint for role update
      const response = await fetch(`/api/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        body: JSON.stringify({ role: newRole })
      });

      if (!response.ok) throw new Error('Failed to update role');
      
      // Update local state
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole as any } : u));
    } catch (err: any) {
      console.error('Error updating role:', err);
      alert('Failed to update user role');
    }
  };

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    const action = currentStatus ? 'Deactivate' : 'Activate';
    if (!confirm(`Are you sure you want to ${action} this user?`)) return;
    
    try {
        const newStatus = !currentStatus;
        const response = await fetch(`/api/users/${userId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
            },
            body: JSON.stringify({ is_active: newStatus })
        });

        if (!response.ok) throw new Error(`Failed to ${action} user`);

        // Update local state
        setUsers(users.map(u => u.id === userId ? { ...u, is_active: newStatus } : u));
    } catch (err: any) {
        console.error('Error updating user status:', err);
        alert(err.message);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
      e.preventDefault();
      setCreating(true);
      setError(null);

      try {
          const response = await fetch('/api/users', {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
              },
              body: JSON.stringify(newUser)
          });

          if (!response.ok) {
              const data = await response.json();
              throw new Error(data.error || 'Failed to create user');
          }

          const createdUser = await response.json();
          setUsers([createdUser, ...users]);
          setShowAddModal(false);
          setNewUser({ name: '', email: '', password: '', role: 'client' });
          alert('User created successfully!');

      } catch (err: any) {
          console.error('Error creating user:', err);
          alert(err.message);
      } finally {
          setCreating(false);
      }
  };

  // Note: Standard Supabase auth management usually requires server-side admin client
  // But for this demo we'll assume we can flag them in the public users table
  // or use a custom RPC if implemented. For now, we'll just toggle a 'role' or similar.

  const filteredUsers = users.filter(user => 
    user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="p-8 text-center">جاري تحميل المستخدمين...</div>;

  return (
    <div className="bg-white rounded-lg shadow border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <User className="h-5 w-5 text-primary-600" />
            إدارة المستخدمين
          </h3>
          <p className="text-sm text-slate-500">إدارة صلاحيات المستخدمين والأدوار</p>
        </div>
        
        <div className="flex items-center gap-3">
            <div className="relative">
                <Search className="absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                    type="text"
                    placeholder="بحث عن مستخدم..."
                    className="pr-9 pl-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none w-full md:w-64"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <Button onClick={() => setShowAddModal(true)} className="flex items-center gap-2">
                <Plus className="h-4 w-4" /> إضافة مستخدم
            </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-600 border-b border-red-100 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          {error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-medium">المستخدم</th>
              <th className="px-6 py-4 font-medium">الدور</th>
              <th className="px-6 py-4 font-medium">الحالة</th>
              <th className="px-6 py-4 font-medium">تاريخ الانضمام</th>
              <th className="px-6 py-4 font-medium text-left">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                  لا يوجد مستخدمين مطابقين للبحث.
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-xs">
                        {user.email?.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{user.name || 'بدون اسم'}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1">
                          <Mail className="h-3 w-3" /> {user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={user.role === 'admin' ? 'primary' : 'secondary'}>
                      {user.role === 'admin' ? (
                        <span className="flex items-center gap-1">
                          <Shield className="h-3 w-3" /> مسؤول
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" /> عميل
                        </span>
                      )}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    {user.is_active ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded-full border border-green-200">
                            <CheckCircle className="h-3 w-3" /> نشط
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 bg-red-50 px-2 py-1 rounded-full border border-red-200">
                            <Ban className="h-3 w-3" /> غير نشط
                        </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {new Date(user.created_at).toLocaleDateString('ar-EG')}
                  </td>
                  <td className="px-6 py-4 text-left">
                    <div className="flex items-center justify-end gap-2" dir="ltr">
                      <button 
                        onClick={() => toggleUserRole(user.id, user.role)}
                        className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-md transition-colors"
                        title={user.role === 'admin' ? "تخفيض إلى عميل" : "ترقية إلى مسؤول"}
                      >
                        <Shield className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => toggleUserStatus(user.id, user.is_active)}
                        className={`p-1.5 rounded-md transition-colors ${
                            user.is_active 
                            ? 'text-slate-400 hover:text-red-600 hover:bg-red-50' 
                            : 'text-slate-400 hover:text-green-600 hover:bg-green-50'
                        }`}
                        title={user.is_active ? "تعطيل المستخدم" : "تفعيل المستخدم"}
                      >
                        {user.is_active ? <Ban className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
              <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                      <h3 className="font-bold text-lg text-slate-900">إضافة مستخدم جديد</h3>
                      <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                          <X className="h-5 w-5" />
                      </button>
                  </div>
                  
                  <form onSubmit={handleCreateUser} className="p-6 space-y-4">
                      <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">الاسم الكامل</label>
                          <input 
                              type="text" 
                              required
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                              value={newUser.name}
                              onChange={e => setNewUser({...newUser, name: e.target.value})}
                          />
                      </div>
                      
                      <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">البريد الإلكتروني</label>
                          <input 
                              type="email" 
                              required
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                              value={newUser.email}
                              onChange={e => setNewUser({...newUser, email: e.target.value})}
                          />
                      </div>

                      <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">كلمة المرور</label>
                          <div className="relative">
                              <Lock className="absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
                              <input 
                                  type="password" 
                                  required
                                  minLength={6}
                                  className="w-full pr-9 pl-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                                  value={newUser.password}
                                  onChange={e => setNewUser({...newUser, password: e.target.value})}
                              />
                          </div>
                          <p className="text-xs text-slate-500 mt-1">يجب أن تكون 6 أحرف على الأقل</p>
                      </div>

                      <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">الدور</label>
                          <select 
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-white"
                              value={newUser.role}
                              onChange={e => setNewUser({...newUser, role: e.target.value})}
                          >
                              <option value="client">عميل (مستخدم قياسي)</option>
                              <option value="admin">مسؤول</option>
                              <option value="professional">مهني قانوني</option>
                          </select>
                      </div>

                      <div className="pt-4 flex justify-end gap-3">
                          <Button type="button" variant="secondary" onClick={() => setShowAddModal(false)}>
                              إلغاء
                          </Button>
                          <Button type="submit" disabled={creating}>
                              {creating ? 'جاري الإنشاء...' : 'إنشاء المستخدم'}
                          </Button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};
