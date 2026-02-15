
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../hooks/useAuthStore';
import { Upload, Trash2, FileText, Download, Shield, X, Plus } from 'lucide-react';

export default function Documents() {
  const { role } = useAuthStore();
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  
  // Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  // Admin Upload Fields
  const [collectionUid, setCollectionUid] = useState('');
  const [versionName, setVersionName] = useState('Original');
  const [docJurisdiction, setDocJurisdiction] = useState('Jordan');
  const [docCategory, setDocCategory] = useState('Labor');

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .order('uploaded_at', { ascending: false });
      
      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
      console.error('Error fetching documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
      setShowUploadModal(true);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('collection_uid', collectionUid);
      formData.append('version_name', versionName);
      formData.append('jurisdiction', docJurisdiction);
      formData.append('category', docCategory);

      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/documents/admin/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Upload failed: ${response.status} ${errorText}`);
      }

      await fetchDocuments();
      alert('File uploaded successfully! Processing started in background.');
      
      // Reset
      setSelectedFile(null);
      setCollectionUid('');
      setShowUploadModal(false);
    } catch (error) {
      console.error('Upload error:', error);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  if (role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="bg-red-50 p-4 rounded-full mb-4">
          <Shield className="h-12 w-12 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Access Denied</h2>
        <p className="text-slate-500 mt-2">You need administrator privileges to view this page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-heading font-bold text-slate-900">Document Management</h2>
          <p className="text-slate-500 mt-1">Upload and manage legal knowledge base documents.</p>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowUploadModal(true)}
            className="btn-primary"
            disabled={uploading}
          >
            <Plus className="mr-2 h-5 w-5" />
            Add New Document
          </button>
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-900">Admin Upload</h3>
              <button 
                onClick={() => setShowUploadModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              {/* File Input */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Select File (PDF, DOCX, TXT, JSON)
                </label>
                {!selectedFile ? (
                  <div className="relative border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:bg-slate-50 transition-colors">
                    <input
                      type="file"
                      id="modal-file-upload"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={handleFileSelect}
                      accept=".pdf,.docx,.txt,.json"
                    />
                    <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                    <span className="text-sm text-slate-500">Click to browse or drag file here</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="flex items-center truncate mr-2">
                      <FileText className="h-5 w-5 text-primary-500 mr-2 flex-shrink-0" />
                      <span className="text-sm font-medium text-slate-700 truncate">{selectedFile.name}</span>
                    </div>
                    <button 
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Metadata Fields */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Collection UID</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., JOR-LAB-1996"
                  className="input-field"
                  value={collectionUid}
                  onChange={(e) => setCollectionUid(e.target.value)}
                />
                <p className="text-xs text-slate-500 mt-1">Unique ID for this law collection</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Jurisdiction</label>
                    <input
                        type="text"
                        className="input-field"
                        value={docJurisdiction}
                        onChange={(e) => setDocJurisdiction(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                    <input
                        type="text"
                        className="input-field"
                        value={docCategory}
                        onChange={(e) => setDocCategory(e.target.value)}
                    />
                  </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Version Name</label>
                <input
                  type="text"
                  className="input-field"
                  value={versionName}
                  onChange={(e) => setVersionName(e.target.value)}
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedFile || uploading}
                  className={`px-4 py-2 text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center ${uploading ? 'opacity-70 cursor-wait' : ''}`}
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload & Ingest
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Existing Document List (Optional: Could list Law Collections instead) */}
      <div className="card p-6 text-center text-slate-500">
          <p>Uploaded documents will appear in the Law Collections database.</p>
      </div>
    </div>
  );
}
