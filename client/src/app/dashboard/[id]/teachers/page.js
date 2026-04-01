'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { useRequirePermission } from '@/lib/permissions';

const subjectOptions = ['Toán', 'Lý', 'Hóa', 'Văn', 'Anh Văn', 'Sinh', 'Sử', 'Địa', 'Tin học'];
const paymentLabels = { per_session: 'Theo buổi', monthly: 'Theo tháng', percentage: 'Theo % học phí' };
const statusLabels = { active: 'Đang dạy', paused: 'Tạm nghỉ', inactive: 'Đã nghỉ' };
const statusColors = {
  active: 'bg-accent-500/15 text-accent-400 border-accent-500/30',
  paused: 'bg-warning-500/15 text-warning-400 border-warning-500/30',
  inactive: 'bg-dark-600/15 text-dark-400 border-dark-600/30'
};
const dayNamesFull = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

export default function TeachersPage() {
  const { id } = useParams();
  const { hasAccess, canManageTeachers } = useRequirePermission('teachers');
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Form
  const [showFormModal, setShowFormModal] = useState(false);
  const [editTeacher, setEditTeacher] = useState(null);
  const [formData, setFormData] = useState({
    fullName: '', phone: '', subjects: [], paymentType: 'per_session', paymentAmount: 200000
  });
  const [customSubject, setCustomSubject] = useState('');

  // Detail
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailTeacher, setDetailTeacher] = useState(null);
  const [detailClasses, setDetailClasses] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  // Account
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountTeacher, setAccountTeacher] = useState(null);
  const [accountForm, setAccountForm] = useState({ username: '', password: '' });
  const [accountError, setAccountError] = useState('');

  // Reset password
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetTeacher, setResetTeacher] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const loadData = useCallback(async () => {
    try {
      let url = `/teachers?branch=${id}`;
      if (search) url += `&search=${search}`;
      const data = await api.get(url);
      setTeachers(data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [id, search]);

  useEffect(() => { loadData(); }, [loadData]);

  const formatMoney = (n) => (n || 0).toLocaleString('vi-VN') + 'đ';

  // ===== DETAIL =====
  const openDetail = async (teacher) => {
    setDetailTeacher(teacher);
    setDetailLoading(true);
    setShowDetailModal(true);
    try {
      const classes = await api.get(`/teachers/${teacher._id}/classes`);
      setDetailClasses(classes);
    } catch { setDetailClasses([]); }
    finally { setDetailLoading(false); }
  };

  // ===== FORM =====
  const resetForm = () => {
    setFormData({ fullName: '', phone: '', subjects: [], paymentType: 'per_session', paymentAmount: 200000 });
    setCustomSubject('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.subjects.length === 0) return alert('Vui lòng chọn ít nhất 1 môn dạy');
    try {
      if (editTeacher) {
        await api.put(`/teachers/${editTeacher._id}`, formData);
      } else {
        await api.post('/teachers', { ...formData, branch: id });
      }
      setShowFormModal(false);
      setEditTeacher(null);
      resetForm();
      loadData();
    } catch (err) { alert(err.message); }
  };

  const handleEdit = (teacher) => {
    setEditTeacher(teacher);
    setFormData({
      fullName: teacher.fullName,
      phone: teacher.phone,
      subjects: teacher.subjects || [],
      paymentType: teacher.paymentType || 'per_session',
      paymentAmount: teacher.paymentAmount || 0
    });
    setShowFormModal(true);
  };

  const handleChangeStatus = async (teacherId, newStatus) => {
    const msgs = { paused: 'Tạm nghỉ', inactive: 'Đã nghỉ', active: 'Kích hoạt lại' };
    if (!confirm(`Xác nhận "${msgs[newStatus]}" cho giáo viên này?`)) return;
    try {
      await api.put(`/teachers/${teacherId}`, { status: newStatus });
      loadData();
      if (showDetailModal && detailTeacher?._id === teacherId) {
        setDetailTeacher({ ...detailTeacher, status: newStatus });
      }
    } catch (err) { alert(err.message); }
  };

  const toggleSubject = (sub) => {
    if (formData.subjects.includes(sub)) {
      setFormData({ ...formData, subjects: formData.subjects.filter(s => s !== sub) });
    } else {
      setFormData({ ...formData, subjects: [...formData.subjects, sub] });
    }
  };

  const addCustomSubject = () => {
    const val = customSubject.trim();
    if (val && !formData.subjects.includes(val)) {
      setFormData({ ...formData, subjects: [...formData.subjects, val] });
      setCustomSubject('');
    }
  };

  // ===== ACCOUNT MANAGEMENT =====
  const openCreateAccount = (teacher) => {
    setAccountTeacher(teacher);
    // Auto-generate username from name
    const normalized = teacher.fullName.toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .replace(/\s+/g, '');
    setAccountForm({ username: normalized, password: '' });
    setAccountError('');
    setShowAccountModal(true);
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setAccountError('');
    if (accountForm.password.length < 6) {
      setAccountError('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    try {
      await api.post(`/teachers/${accountTeacher._id}/create-account`, accountForm);
      setShowAccountModal(false);
      loadData();
      alert('Tạo tài khoản thành công!');
    } catch (err) {
      setAccountError(err.message);
    }
  };

  const openResetPassword = (teacher) => {
    setResetTeacher(teacher);
    setNewPassword('');
    setShowResetModal(true);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/teachers/${resetTeacher._id}/reset-password`, { newPassword });
      setShowResetModal(false);
      alert('Đặt lại mật khẩu thành công!');
    } catch (err) { alert(err.message); }
  };

  if (!hasAccess) return null;

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Giáo viên</h1>
          <p className="text-dark-400 text-sm mt-1">Tổng: {teachers.filter(t => t.status === 'active').length} đang dạy / {teachers.length} giáo viên</p>
        </div>
        {canManageTeachers && (
          <button onClick={() => { resetForm(); setEditTeacher(null); setShowFormModal(true); }}
            className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            Thêm giáo viên
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên, SĐT, môn dạy..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm placeholder-dark-500 focus:outline-none focus:border-primary-500" />
      </div>

      {/* Teacher Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {teachers.map(teacher => (
          <div key={teacher._id} className="glass rounded-xl p-5 hover:bg-white/8 transition-all group cursor-pointer" onClick={() => openDetail(teacher)}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-bold text-sm">
                  {teacher.fullName.split(' ').pop().charAt(0)}
                </div>
                <div>
                  <h3 className="font-semibold text-white group-hover:text-primary-300 transition-colors">{teacher.fullName}</h3>
                  <p className="text-xs text-dark-400">{teacher.phone}</p>
                </div>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] border ${statusColors[teacher.status]}`}>
                {statusLabels[teacher.status]}
              </span>
            </div>

            {/* Subjects */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {teacher.subjects?.map(sub => (
                <span key={sub} className="px-2 py-0.5 rounded-md bg-primary-500/10 text-primary-300 text-[10px]">{sub}</span>
              ))}
            </div>

            {/* Payment & Account */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-dark-400">{paymentLabels[teacher.paymentType]}: <span className="text-white font-medium">{teacher.paymentType === 'percentage' ? `${teacher.paymentAmount}%` : formatMoney(teacher.paymentAmount)}</span></span>
              {teacher.user ? (
                <span className="flex items-center gap-1 text-accent-400" title={`TK: ${teacher.user.username}`}>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                  Có TK
                </span>
              ) : (
                <span className="text-dark-500">Chưa có TK</span>
              )}
            </div>

            {/* Quick actions */}
            {canManageTeachers && (
              <div className="flex items-center gap-1 mt-3 pt-3 border-t border-white/5 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                <button onClick={() => handleEdit(teacher)} className="px-2 py-1 rounded-lg hover:bg-white/5 text-dark-400 hover:text-primary-400 text-xs transition-colors">✏️ Sửa</button>
                {!teacher.user && (
                  <button onClick={() => openCreateAccount(teacher)} className="px-2 py-1 rounded-lg hover:bg-accent-500/10 text-dark-400 hover:text-accent-400 text-xs transition-colors">🔑 Cấp TK</button>
                )}
                {teacher.status === 'active' && (
                  <button onClick={() => handleChangeStatus(teacher._id, 'paused')} className="px-2 py-1 rounded-lg hover:bg-warning-500/10 text-dark-400 hover:text-warning-400 text-xs transition-colors">⏸️ Nghỉ</button>
                )}
              </div>
            )}
          </div>
        ))}
        {teachers.length === 0 && (
          <div className="col-span-full glass rounded-2xl p-12 text-center">
            <p className="text-dark-400 text-sm">Chưa có giáo viên nào</p>
          </div>
        )}
      </div>

      {/* ===== TEACHER DETAIL MODAL ===== */}
      {showDetailModal && detailTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowDetailModal(false)}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-xl font-bold">
                  {detailTeacher.fullName.split(' ').pop().charAt(0)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{detailTeacher.fullName}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`px-2 py-0.5 rounded-full text-xs border ${statusColors[detailTeacher.status]}`}>{statusLabels[detailTeacher.status]}</span>
                    {detailTeacher.user ? (
                      <span className="px-2 py-0.5 rounded-md bg-accent-500/15 text-accent-400 text-xs">🔑 {detailTeacher.user.username}</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-dark-700 text-dark-400 text-xs">Chưa có tài khoản</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {canManageTeachers && (
                  <button onClick={() => { setShowDetailModal(false); handleEdit(detailTeacher); }}
                    className="px-3 py-1.5 rounded-lg bg-primary-500/15 text-primary-400 text-xs hover:bg-primary-500/25 transition-colors">✏️ Sửa</button>
                )}
                <button onClick={() => setShowDetailModal(false)} className="p-1.5 rounded-lg hover:bg-white/10 text-dark-400 hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>

            {detailLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="space-y-5">
                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-dark-800/50 p-3">
                    <p className="text-[10px] text-dark-500 uppercase mb-1">Số điện thoại</p>
                    <p className="text-sm text-white font-medium">{detailTeacher.phone}</p>
                  </div>
                  <div className="rounded-xl bg-dark-800/50 p-3">
                    <p className="text-[10px] text-dark-500 uppercase mb-1">Hình thức thanh toán</p>
                    <p className="text-sm text-white">{paymentLabels[detailTeacher.paymentType]}</p>
                    <p className="text-xs text-accent-400 font-medium">{detailTeacher.paymentType === 'percentage' ? `${detailTeacher.paymentAmount}%` : formatMoney(detailTeacher.paymentAmount)}</p>
                  </div>
                </div>

                {/* Subjects */}
                <div>
                  <h3 className="text-xs text-dark-500 uppercase mb-2">Môn giảng dạy</h3>
                  <div className="flex flex-wrap gap-2">
                    {detailTeacher.subjects?.map(sub => (
                      <span key={sub} className="px-3 py-1 rounded-lg bg-primary-500/15 border border-primary-500/20 text-primary-300 text-sm">{sub}</span>
                    ))}
                  </div>
                </div>

                {/* Teaching Classes */}
                <div>
                  <h3 className="text-sm font-semibold text-white mb-3">📚 Lớp đang dạy ({detailClasses.length})</h3>
                  {detailClasses.length === 0 ? (
                    <p className="text-sm text-dark-500 bg-dark-800/30 rounded-xl p-4 text-center">Chưa phụ trách lớp nào</p>
                  ) : (
                    <div className="space-y-2">
                      {detailClasses.map(cls => (
                        <div key={cls._id} className="rounded-xl bg-dark-800/50 border border-dark-700/50 p-3">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-medium text-white">{cls.name}</h4>
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary-500/15 text-primary-300">{cls.subject}</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-dark-400">
                              <span>👥 {cls.students?.length || 0}/{cls.maxStudents}</span>
                              <span>🚪 {cls.room?.name || '—'}</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {cls.schedule?.map((s, i) => (
                              <span key={i} className="px-2 py-0.5 rounded-md bg-dark-700/80 text-[10px] text-dark-300">
                                {dayNamesFull[s.dayOfWeek]} {s.startTime}-{s.endTime}
                              </span>
                            ))}
                          </div>
                          <p className="text-xs text-accent-400 mt-1.5">Học phí: {formatMoney(cls.tuitionFee)}/tháng</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Weekly schedule summary */}
                  {detailClasses.length > 0 && (
                    <div className="mt-4 rounded-xl bg-dark-800/50 p-3">
                      <h4 className="text-xs text-dark-500 uppercase mb-2">Tổng hợp lịch tuần</h4>
                      <div className="grid grid-cols-7 gap-1 text-center">
                        {[1, 2, 3, 4, 5, 6, 0].map(d => {
                          const dayClasses = detailClasses.filter(c => c.schedule?.some(s => s.dayOfWeek === d));
                          return (
                            <div key={d} className={`rounded-lg p-2 ${dayClasses.length > 0 ? 'bg-primary-500/10 border border-primary-500/20' : 'bg-dark-700/30'}`}>
                              <p className="text-[10px] text-dark-400 mb-1">{['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d]}</p>
                              <p className={`text-xs font-medium ${dayClasses.length > 0 ? 'text-primary-300' : 'text-dark-600'}`}>
                                {dayClasses.length > 0 ? `${dayClasses.length} lớp` : '—'}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Account section */}
                {canManageTeachers && (
                  <div className="pt-4 border-t border-white/5">
                    <h3 className="text-sm font-semibold text-white mb-3">🔑 Tài khoản đăng nhập</h3>
                    {detailTeacher.user ? (
                      <div className="rounded-xl bg-dark-800/50 border border-dark-700/50 p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-white">Tên đăng nhập: <span className="font-mono text-primary-300">{detailTeacher.user.username}</span></p>
                            <p className="text-xs text-dark-400 mt-1">Vai trò: Giáo viên · Trạng thái: {detailTeacher.user.isActive !== false ? '✅ Hoạt động' : '🔒 Đã khóa'}</p>
                          </div>
                          <button onClick={() => { setShowDetailModal(false); openResetPassword(detailTeacher); }}
                            className="px-3 py-1.5 rounded-lg bg-warning-500/15 text-warning-400 text-xs hover:bg-warning-500/25 transition-colors">
                            🔄 Đổi mật khẩu
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-dark-800/50 border border-dark-700/50 border-dashed p-4 text-center">
                        <p className="text-sm text-dark-400 mb-3">Giáo viên chưa có tài khoản đăng nhập</p>
                        <button onClick={() => { setShowDetailModal(false); openCreateAccount(detailTeacher); }}
                          className="px-4 py-2 rounded-xl bg-accent-500/15 text-accent-400 text-sm hover:bg-accent-500/25 transition-colors">
                          🔑 Cấp tài khoản ngay
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Status actions */}
                {canManageTeachers && (
                  <div className="pt-3 border-t border-white/5">
                    <h3 className="text-xs text-dark-500 uppercase mb-2">Thay đổi trạng thái</h3>
                    <div className="flex items-center gap-2">
                      {detailTeacher.status !== 'active' && (
                        <button onClick={() => handleChangeStatus(detailTeacher._id, 'active')}
                          className="px-3 py-1.5 rounded-lg bg-accent-500/15 text-accent-400 text-xs hover:bg-accent-500/25 transition-colors">✅ Kích hoạt</button>
                      )}
                      {detailTeacher.status === 'active' && (
                        <button onClick={() => handleChangeStatus(detailTeacher._id, 'paused')}
                          className="px-3 py-1.5 rounded-lg bg-warning-500/15 text-warning-400 text-xs hover:bg-warning-500/25 transition-colors">⏸️ Tạm nghỉ</button>
                      )}
                      {detailTeacher.status !== 'inactive' && (
                        <button onClick={() => handleChangeStatus(detailTeacher._id, 'inactive')}
                          className="px-3 py-1.5 rounded-lg bg-danger-500/15 text-danger-400 text-xs hover:bg-danger-500/25 transition-colors">🛑 Đã nghỉ</button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== ADD/EDIT FORM MODAL ===== */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => { setShowFormModal(false); setEditTeacher(null); }}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-semibold text-white mb-4">{editTeacher ? 'Sửa thông tin giáo viên' : 'Thêm giáo viên mới'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-sm text-dark-300 mb-1">Họ tên *</label>
                  <input type="text" value={formData.fullName} onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" required />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-sm text-dark-300 mb-1">Số điện thoại *</label>
                  <input type="tel" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" required />
                </div>
              </div>

              {/* Subjects */}
              <div>
                <label className="block text-sm text-dark-300 mb-2">Môn giảng dạy *</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {subjectOptions.map(sub => {
                    const isSelected = formData.subjects.includes(sub);
                    return (
                      <button type="button" key={sub} onClick={() => toggleSubject(sub)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 flex items-center gap-1.5 ${
                          isSelected ? 'bg-primary-500/20 border-2 border-primary-500/50 text-primary-300' : 'bg-dark-800 border border-dark-700 text-dark-400 hover:border-dark-500'
                        }`}>
                        <span className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[10px] ${isSelected ? 'bg-primary-500 text-white' : 'bg-dark-700 border border-dark-600'}`}>
                          {isSelected && '✓'}
                        </span>
                        {sub}
                      </button>
                    );
                  })}
                </div>
                {/* Custom subjects */}
                {formData.subjects.filter(s => !subjectOptions.includes(s)).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {formData.subjects.filter(s => !subjectOptions.includes(s)).map(s => (
                      <span key={s} className="px-2.5 py-1 rounded-lg bg-accent-500/15 border border-accent-500/30 text-accent-400 text-xs flex items-center gap-1.5">
                        {s}
                        <button type="button" onClick={() => toggleSubject(s)} className="hover:text-danger-400">✕</button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input type="text" value={customSubject} onChange={e => setCustomSubject(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomSubject(); } }}
                    className="flex-1 px-3 py-2 rounded-lg bg-dark-800 border border-dark-700 text-white text-sm placeholder-dark-500 focus:outline-none focus:border-primary-500"
                    placeholder="Môn khác + Enter" />
                  <button type="button" onClick={addCustomSubject}
                    className="px-3 py-2 rounded-lg bg-primary-500/15 text-primary-400 text-sm hover:bg-primary-500/25 transition-colors">Thêm</button>
                </div>
              </div>

              {/* Payment */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Hình thức trả lương</label>
                  <select value={formData.paymentType} onChange={e => setFormData({ ...formData, paymentType: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500">
                    <option value="per_session">Theo buổi</option>
                    <option value="monthly">Theo tháng</option>
                    <option value="percentage">Theo % học phí</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-dark-300 mb-1">
                    {formData.paymentType === 'percentage' ? 'Phần trăm (%)' : 'Số tiền (VNĐ)'}
                  </label>
                  <input type="number" value={formData.paymentAmount} onChange={e => setFormData({ ...formData, paymentAmount: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500"
                    min={0} step={formData.paymentType === 'percentage' ? 1 : 10000} />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowFormModal(false); setEditTeacher(null); }}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-dark-300 text-sm hover:bg-dark-700 transition-colors">Hủy</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors">
                  {editTeacher ? 'Cập nhật' : 'Thêm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== CREATE ACCOUNT MODAL ===== */}
      {showAccountModal && accountTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowAccountModal(false)}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-semibold text-white mb-1">🔑 Cấp tài khoản</h2>
            <p className="text-sm text-dark-400 mb-4">Tạo tài khoản cho GV <span className="text-white font-medium">{accountTeacher.fullName}</span></p>

            {accountError && (
              <div className="mb-4 p-3 rounded-xl bg-danger-500/10 border border-danger-500/20 text-sm text-danger-400">{accountError}</div>
            )}

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <label className="block text-sm text-dark-300 mb-1">Tên đăng nhập *</label>
                <input type="text" value={accountForm.username} onChange={e => setAccountForm({ ...accountForm, username: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500 font-mono"
                  required minLength={3} />
                <p className="text-[10px] text-dark-500 mt-1">Ít nhất 3 ký tự, không dấu</p>
              </div>
              <div>
                <label className="block text-sm text-dark-300 mb-1">Mật khẩu *</label>
                <input type="text" value={accountForm.password} onChange={e => setAccountForm({ ...accountForm, password: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500 font-mono"
                  required minLength={6} placeholder="Ít nhất 6 ký tự" />
              </div>
              <div className="rounded-xl bg-dark-800/50 p-3 text-xs text-dark-400">
                <p className="mb-1">📌 Sau khi tạo, giáo viên có thể đăng nhập để:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>Xem lịch dạy của mình</li>
                  <li>Điểm danh lớp học</li>
                  <li>Xem danh sách học viên trong lớp</li>
                </ul>
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowAccountModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-dark-300 text-sm hover:bg-dark-700 transition-colors">Hủy</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-accent-600 hover:bg-accent-500 text-white text-sm font-medium transition-colors">
                  Tạo tài khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== RESET PASSWORD MODAL ===== */}
      {showResetModal && resetTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowResetModal(false)}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-semibold text-white mb-1">🔄 Đặt lại mật khẩu</h2>
            <p className="text-sm text-dark-400 mb-4">GV <span className="text-white font-medium">{resetTeacher.fullName}</span> · TK: <span className="font-mono text-primary-300">{resetTeacher.user?.username}</span></p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-sm text-dark-300 mb-1">Mật khẩu mới *</label>
                <input type="text" value={newPassword} onChange={e => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500 font-mono"
                  required minLength={6} placeholder="Ít nhất 6 ký tự" />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowResetModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-dark-300 text-sm hover:bg-dark-700 transition-colors">Hủy</button>
                <button type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-warning-600 hover:bg-warning-500 text-white text-sm font-medium transition-colors">
                  Đổi mật khẩu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
