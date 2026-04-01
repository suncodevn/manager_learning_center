'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useBranch } from '@/contexts/BranchContext';
import api from '@/lib/api';

export default function BranchesPage() {
  const { user, logout, loading: authLoading } = useAuth();
  const { setCurrentBranch } = useBranch();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Branch management state
  const [showModal, setShowModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [formData, setFormData] = useState({ name: '', address: '', phone: '', description: '' });
  
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
      return;
    }
    if (user) {
      loadBranches();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const loadBranches = async () => {
    try {
      const data = await api.get('/branches');
      setBranches(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectBranch = (branch) => {
    setCurrentBranch(branch);
    router.push(`/dashboard/${branch._id}`);
  };

  const handleEditBranch = (e, branch) => {
    e.stopPropagation();
    setEditingBranch(branch);
    setFormData({ name: branch.name, address: branch.address, phone: branch.phone || '', description: branch.description || '' });
    setShowModal(true);
  };

  const handleAddBranch = () => {
    setEditingBranch(null);
    setFormData({ name: '', address: '', phone: '', description: '' });
    setShowModal(true);
  };

  const handleSaveBranch = async (e) => {
    e.preventDefault();
    try {
      if (editingBranch) {
        await api.put(`/branches/${editingBranch._id}`, formData);
      } else {
        await api.post('/branches', formData);
      }
      setShowModal(false);
      loadBranches();
    } catch (err) {
      alert(err.message || 'Lỗi lưu thông tin cơ sở');
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-950 bg-mesh">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const roleLabels = {
    admin: 'Quản trị viên',
    manager: 'Quản lý cơ sở',
    teacher: 'Giáo viên',
    staff: 'Nhân viên'
  };

  const gradientColors = [
    'from-primary-600 to-indigo-600',
    'from-accent-600 to-teal-600',
    'from-purple-600 to-pink-600',
    'from-amber-600 to-orange-600',
    'from-cyan-600 to-blue-600',
    'from-rose-600 to-red-600',
  ];

  return (
    <div className="min-h-screen bg-dark-950 bg-mesh">
      {/* Decorative */}
      <div className="fixed top-[-15%] right-[-10%] w-[600px] h-[600px] rounded-full bg-primary-600/8 blur-[150px]" />
      <div className="fixed bottom-[-15%] left-[-10%] w-[600px] h-[600px] rounded-full bg-accent-500/8 blur-[150px]" />

      {/* Header */}
      <header className="relative z-10 border-b border-white/5">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">EduCenter</h1>
              <p className="text-xs text-dark-400">Quản lý trung tâm dạy thêm</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-white">{user?.fullName}</p>
              <p className="text-xs text-dark-400">{roleLabels[user?.role] || user?.role}</p>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-lg hover:bg-white/5 text-dark-400 hover:text-white transition-colors"
              title="Đăng xuất"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 max-w-6xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-10 flex-wrap gap-4">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">Chọn cơ sở</h2>
            <p className="text-dark-400">Chọn cơ sở bạn muốn quản lý</p>
          </div>
          {user?.role === 'admin' && (
            <button onClick={handleAddBranch}
              className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-medium transition-colors flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Thêm cơ sở
            </button>
          )}
        </div>

        {branches.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-800 flex items-center justify-center">
              <svg className="w-8 h-8 text-dark-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <p className="text-dark-400">Chưa có cơ sở nào</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {branches.map((branch, i) => (
              <button
                key={branch._id}
                onClick={() => handleSelectBranch(branch)}
                className="group relative text-left glass rounded-2xl p-6 hover:bg-white/8 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-primary-500/5"
              >
                {/* Edit Button */}
                {user?.role === 'admin' && (
                  <div onClick={(e) => handleEditBranch(e, branch)} className="absolute top-4 right-4 p-2 rounded-lg bg-dark-800/80 hover:bg-primary-500 hover:text-white text-dark-400 transition-colors z-10 opacity-0 group-hover:opacity-100">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </div>
                )}

                {/* Branch icon */}
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradientColors[i % gradientColors.length]} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>

                {/* Branch info */}
                <h3 className="text-lg font-semibold text-white mb-1 group-hover:text-primary-300 transition-colors">
                  {branch.name}
                </h3>
                <p className="text-sm text-dark-400 mb-4 line-clamp-1">{branch.address}</p>

                {/* Stats */}
                {branch.stats && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg bg-dark-800/50 px-3 py-2">
                      <p className="text-xs text-dark-400">Học viên</p>
                      <p className="text-lg font-bold text-white">{branch.stats.studentCount}</p>
                    </div>
                    <div className="rounded-lg bg-dark-800/50 px-3 py-2">
                      <p className="text-xs text-dark-400">Giáo viên</p>
                      <p className="text-lg font-bold text-white">{branch.stats.teacherCount}</p>
                    </div>
                    <div className="rounded-lg bg-dark-800/50 px-3 py-2">
                      <p className="text-xs text-dark-400">Phòng học</p>
                      <p className="text-lg font-bold text-white">{branch.stats.roomCount}</p>
                    </div>
                    <div className="rounded-lg bg-dark-800/50 px-3 py-2">
                      <p className="text-xs text-dark-400">Lớp học</p>
                      <p className="text-lg font-bold text-white">{branch.stats.classCount}</p>
                    </div>
                  </div>
                )}

                {/* Arrow */}
                <div className="mt-4 flex items-center gap-1 text-sm text-primary-400 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Vào quản lý</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      {/* Branch Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="glass-strong rounded-2xl w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingBranch ? 'Cập nhật cơ sở' : 'Thêm cơ sở mới'}
              </h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-white/5 text-dark-400 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleSaveBranch} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1.5">Tên cơ sở <span className="text-danger-500">*</span></label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="VD: Chi nhánh Quận 1" required
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800/50 border border-dark-700/50 text-white text-sm focus:outline-none focus:border-primary-500" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1.5">Địa chỉ <span className="text-danger-500">*</span></label>
                <input type="text" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="VD: 123 Đường ABC, Phường X, Quận Y" required
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800/50 border border-dark-700/50 text-white text-sm focus:outline-none focus:border-primary-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1.5">Hotline / Điện thoại</label>
                <input type="text" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="VD: 0909.123.456"
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800/50 border border-dark-700/50 text-white text-sm focus:outline-none focus:border-primary-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-300 mb-1.5">Mô tả thêm</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2} placeholder="Thông tin thêm về cơ sở..."
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800/50 border border-dark-700/50 text-white text-sm focus:outline-none focus:border-primary-500 resize-none" />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl hover:bg-white/5 text-dark-300 text-sm font-medium transition-colors">
                  Hủy
                </button>
                <button type="submit"
                  className="px-6 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors">
                  {editingBranch ? 'Cập nhật' : 'Tạo mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
