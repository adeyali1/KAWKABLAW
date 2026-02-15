import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../hooks/useAuthStore';
import { Link } from 'react-router-dom';
import { FileText, Clock, CheckCircle, Plus, Search, Filter } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [consultations, setConsultations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConsultations();
  }, []);

  const fetchConsultations = async () => {
    try {
      let query = supabase
        .from('consultations')
        .select('*')
        .order('created_at', { ascending: false });

      const { data, error } = await query;
      if (error) throw error;
      setConsultations(data || []);
    } catch (error) {
      console.error('Error fetching consultations:', error);
    } finally {
      setLoading(false);
    }
  };

  const pendingCount = consultations.filter(c => c.status === 'pending' || c.status === 'processing').length;
  const completedCount = consultations.filter(c => c.status === 'completed').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-heading font-bold text-slate-900">مرحباً بك، {user?.user_metadata?.name?.split(' ')[0]}</h2>
          <p className="text-slate-500 mt-1">إليك ملخص لمحادثاتك القانونية.</p>
        </div>
        <Link
          to="/consultations/new"
          className="btn-primary shadow-lg shadow-primary-500/30"
        >
          <Plus className="h-5 w-5 ml-2" />
          بدء استشارة جديدة
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        {/* Stats Cards */}
        <div className="card p-6 border-r-4 border-primary-500 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">إجمالي القضايا</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">{consultations.length}</p>
            </div>
            <div className="bg-primary-50 p-3 rounded-full">
              <FileText className="h-6 w-6 text-primary-600" />
            </div>
          </div>
        </div>

        <div className="card p-6 border-r-4 border-yellow-500 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">قيد المعالجة</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">{pendingCount}</p>
            </div>
            <div className="bg-yellow-50 p-3 rounded-full">
              <Clock className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="card p-6 border-r-4 border-green-500 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">مكتملة</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">{completedCount}</p>
            </div>
            <div className="bg-green-50 p-3 rounded-full">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className="text-lg leading-6 font-bold text-slate-900">المحادثات الأخيرة</h3>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="بحث في القضايا..." 
                className="pl-4 pr-9 py-2 border border-gray-200 rounded-lg text-sm focus:ring-primary-500 focus:border-primary-500 outline-none w-full sm:w-64"
              />
            </div>
            <button className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500">
              <Filter className="h-4 w-4" />
            </button>
          </div>
        </div>
        
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-slate-500">جاري تحميل استشاراتك...</p>
          </div>
        ) : consultations.length === 0 ? (
          <div className="p-12 text-center bg-slate-50/50">
            <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900">لا توجد محادثات بعد</h3>
            <p className="text-slate-500 mt-1 mb-6">ابدأ بإنشاء أول جلسة محادثة قانونية.</p>
            <Link to="/consultations/new" className="btn-primary">بدء محادثة</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">موضوع المحادثة</th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">التصنيف</th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الحالة</th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">التاريخ</th>
                  <th scope="col" className="relative px-6 py-3">
                    <span className="sr-only">فتح</span>
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {consultations.map((consultation) => (
                  <tr key={consultation.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-primary-50 rounded-lg flex items-center justify-center">
                          <FileText className="h-5 w-5 text-primary-600" />
                        </div>
                        <div className="mr-4">
                            <Link to={`/consultations/${consultation.id}`} className="text-sm font-medium text-slate-900 hover:text-primary-600 block">
                              {consultation.title}
                            </Link>
                            <div className="text-xs text-slate-500 truncate max-w-xs">{consultation.description.substring(0, 40)}...</div>
                          </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-slate-100 text-slate-800 capitalize">
                        {consultation.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${
                        consultation.status === 'completed' ? 'bg-green-100 text-green-800' : 
                        consultation.status === 'processing' ? 'bg-yellow-100 text-yellow-800' : 
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {consultation.status === 'pending' ? 'قيد الانتظار' : 
                         consultation.status === 'processing' ? 'قيد المعالجة' : 
                         consultation.status === 'completed' ? 'مكتملة' : consultation.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(consultation.created_at).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-left text-sm font-medium">
                      <Link to={`/consultations/${consultation.id}`} className="text-primary-600 hover:text-primary-900 font-medium">
                        فتح المحادثة
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
