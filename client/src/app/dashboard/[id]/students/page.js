'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { useRequirePermission } from '@/lib/permissions';

const gradeLabels = { 6: 'Lớp 6', 7: 'Lớp 7', 8: 'Lớp 8', 9: 'Lớp 9' };
const statusLabels = { active: 'Đang học', paused: 'Tạm nghỉ', inactive: 'Đã nghỉ' };
const statusColors = {
  active: 'bg-accent-500/15 text-accent-400 border-accent-500/30',
  paused: 'bg-warning-500/15 text-warning-400 border-warning-500/30',
  inactive: 'bg-dark-600/15 text-dark-400 border-dark-600/30'
};

export default function StudentsPage() {
  const { id } = useParams();
  const { hasAccess, canManageStudents } = useRequirePermission('students');
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');

  // Add/edit
  const [showFormModal, setShowFormModal] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [formData, setFormData] = useState({
    fullName: '', grade: 6, school: '', parentPhone: '', parentPhone2: '', parentName: '', note: ''
  });

  // Detail
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailStudent, setDetailStudent] = useState(null);
  const [detailClasses, setDetailClasses] = useState([]);
  const [detailFees, setDetailFees] = useState([]);
  const [detailAttendance, setDetailAttendance] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      let url = `/students?branch=${id}`;
      if (search) url += `&search=${search}`;
      if (gradeFilter) url += `&grade=${gradeFilter}`;
      if (statusFilter) url += `&status=${statusFilter}`;

      const [studentData, statsData] = await Promise.all([
        api.get(url),
        api.get(`/students/stats?branch=${id}`)
      ]);
      setStudents(studentData.students || studentData);
      setStats(statsData);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [id, search, gradeFilter, statusFilter]);

  useEffect(() => { loadData(); }, [loadData]);

  // ===== DETAIL =====
  const openDetail = async (student) => {
    setDetailStudent(student);
    setDetailLoading(true);
    setShowDetailModal(true);
    setDetailClasses([]);
    setDetailFees([]);
    setDetailAttendance(null);

    try {
      // Get classes this student is in
      const allClasses = await api.get(`/classes?branch=${id}&status=active`);
      const enrolled = allClasses.filter(c =>
        c.students?.some(s => (s._id || s) === student._id)
      );
      setDetailClasses(enrolled);

      // Get fees
      try {
        const now = new Date();
        const feesData = await api.get(`/finance/fees?branch=${id}&month=${now.getMonth() + 1}&year=${now.getFullYear()}`);
        const studentFees = (feesData.fees || []).filter(f =>
          (f.student?._id || f.student) === student._id
        );
        setDetailFees(studentFees);
      } catch { setDetailFees([]); }

      // Get attendance summary
      try {
        const attData = await api.get(`/attendance/student/${student._id}`);
        // Backend returns { stats: { total, attended, absent, rate }, records: [...] }
        const s = attData.stats || attData;
        setDetailAttendance({
          totalSessions: s.total || s.totalSessions || 0,
          presentCount: s.attended || s.presentCount || 0,
          absentCount: s.absent || s.absentCount || 0,
          attendanceRate: s.rate || s.attendanceRate || 0
        });
      } catch { setDetailAttendance(null); }

    } catch (err) { console.error(err); }
    finally { setDetailLoading(false); }
  };

  // ===== FORM =====
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editStudent) {
        await api.put(`/students/${editStudent._id}`, formData);
      } else {
        await api.post('/students', { ...formData, branch: id });
      }
      setShowFormModal(false);
      setEditStudent(null);
      resetForm();
      loadData();
    } catch (err) { alert(err.message); }
  };

  const handleEdit = (student) => {
    setEditStudent(student);
    setFormData({
      fullName: student.fullName, grade: student.grade, school: student.school || '',
      parentPhone: student.parentPhone, parentPhone2: student.parentPhone2 || '',
      parentName: student.parentName || '', note: student.note || ''
    });
    setShowFormModal(true);
  };

  const handleEditFromDetail = () => {
    setShowDetailModal(false);
    handleEdit(detailStudent);
  };

  const handleChangeStatus = async (studentId, newStatus) => {
    const msgs = { paused: 'Tạm nghỉ', inactive: 'Đã nghỉ', active: 'Kích hoạt lại' };
    if (!confirm(`Xác nhận chuyển trạng thái "${msgs[newStatus]}" cho học viên này?`)) return;
    try {
      await api.put(`/students/${studentId}`, { status: newStatus });
      loadData();
      if (showDetailModal && detailStudent?._id === studentId) {
        setDetailStudent({ ...detailStudent, status: newStatus });
      }
    } catch (err) { alert(err.message); }
  };

  const resetForm = () => {
    setFormData({ fullName: '', grade: 6, school: '', parentPhone: '', parentPhone2: '', parentName: '', note: '' });
  };

  const formatMoney = (n) => (n || 0).toLocaleString('vi-VN') + 'đ';
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('vi-VN') : '—';
  const dayNamesFull = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

  if (!hasAccess) return null;

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Học viên</h1>
          <p className="text-dark-400 text-sm mt-1">Tổng: {stats?.total || students.length} học viên</p>
        </div>
        {canManageStudents && (
          <button onClick={() => { resetForm(); setEditStudent(null); setShowFormModal(true); }}
            className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            Thêm học viên
          </button>
        )}
      </div>

      {/* Stats by Grade */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[6, 7, 8, 9].map(grade => {
            const found = stats.byGrade?.find(s => s.grade === grade);
            const count = found ? found.count : 0;
            return (
              <button key={grade} onClick={() => setGradeFilter(gradeFilter == grade ? '' : String(grade))}
                className={`glass rounded-xl p-4 text-left transition-all hover:bg-white/8 ${gradeFilter == grade ? 'ring-2 ring-primary-500' : ''}`}>
                <p className="text-sm text-dark-400 mb-1">Lớp {grade}</p>
                <p className="text-2xl font-bold text-white">{count}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên, SĐT, trường..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm placeholder-dark-500 focus:outline-none focus:border-primary-500" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500">
          <option value="">Tất cả TT</option>
          <option value="active">Đang học</option>
          <option value="paused">Tạm nghỉ</option>
          <option value="inactive">Đã nghỉ</option>
        </select>
      </div>

      {/* Student Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Họ tên</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Khối</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Trường</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">SĐT Phụ huynh</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Học phí</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Trạng thái</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Ngày ĐK</th>
                <th className="w-28" />
              </tr>
            </thead>
            <tbody>
              {students.map(student => (
                <tr key={student._id} className="border-b border-white/5 last:border-0 hover:bg-white/3 transition-colors cursor-pointer"
                  onClick={() => openDetail(student)}>
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-white">{student.fullName}</p>
                    {student.parentName && <p className="text-xs text-dark-500">PH: {student.parentName}</p>}
                  </td>
                  <td className="px-4 py-3 text-sm text-dark-300">{gradeLabels[student.grade]}</td>
                  <td className="px-4 py-3 text-sm text-dark-400">{student.school || '—'}</td>
                  <td className="px-4 py-3 text-sm text-dark-300">{student.parentPhone}</td>
                  <td className="px-4 py-3">
                    {student.feeDebt && student.feeDebt.missingCount > 0 ? (
                      <span className="inline-block px-2 py-0.5 rounded text-xs bg-danger-500/15 text-danger-400 font-medium">
                        Nợ {student.feeDebt.missingCount}T
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded text-xs bg-accent-500/15 text-accent-400 font-medium">
                        Đã đóng đủ
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs border ${statusColors[student.status]}`}>
                      {statusLabels[student.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-dark-400">{formatDate(student.enrollDate)}</td>
                  <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center gap-1">
                      <button onClick={() => openDetail(student)} className="p-1.5 rounded-lg hover:bg-white/5 text-dark-400 hover:text-primary-400 transition-colors" title="Chi tiết">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      </button>
                      {canManageStudents && (
                        <>
                          <button onClick={() => handleEdit(student)} className="p-1.5 rounded-lg hover:bg-white/5 text-dark-400 hover:text-primary-400 transition-colors" title="Sửa">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                          </button>
                          {student.status === 'active' && (
                            <button onClick={() => handleChangeStatus(student._id, 'paused')} className="p-1.5 rounded-lg hover:bg-warning-500/10 text-dark-400 hover:text-warning-400 transition-colors" title="Tạm nghỉ">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-dark-400 text-sm">Không tìm thấy học viên nào</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===== STUDENT DETAIL MODAL ===== */}
      {showDetailModal && detailStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowDetailModal(false)}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-xl font-bold">
                  {detailStudent.fullName.charAt(0)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{detailStudent.fullName}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="px-2 py-0.5 rounded-md bg-primary-500/15 text-primary-300 text-xs">{gradeLabels[detailStudent.grade]}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs border ${statusColors[detailStudent.status]}`}>
                      {statusLabels[detailStudent.status]}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {canManageStudents && (
                  <button onClick={handleEditFromDetail} className="px-3 py-1.5 rounded-lg bg-primary-500/15 text-primary-400 text-xs hover:bg-primary-500/25 transition-colors">
                    ✏️ Sửa
                  </button>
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
                    <p className="text-[10px] text-dark-500 uppercase mb-1">Trường</p>
                    <p className="text-sm text-white">{detailStudent.school || '—'}</p>
                  </div>
                  <div className="rounded-xl bg-dark-800/50 p-3">
                    <p className="text-[10px] text-dark-500 uppercase mb-1">Ngày đăng ký</p>
                    <p className="text-sm text-white">{formatDate(detailStudent.enrollDate || detailStudent.createdAt)}</p>
                  </div>
                  <div className="rounded-xl bg-dark-800/50 p-3">
                    <p className="text-[10px] text-dark-500 uppercase mb-1">SĐT Phụ huynh</p>
                    <p className="text-sm text-white font-medium">{detailStudent.parentPhone}</p>
                    {detailStudent.parentPhone2 && <p className="text-xs text-dark-400">{detailStudent.parentPhone2}</p>}
                  </div>
                  <div className="rounded-xl bg-dark-800/50 p-3">
                    <p className="text-[10px] text-dark-500 uppercase mb-1">Phụ huynh</p>
                    <p className="text-sm text-white">{detailStudent.parentName || '—'}</p>
                  </div>
                </div>

                {/* Note */}
                {detailStudent.note && (
                  <div className="rounded-xl bg-dark-800/50 p-3">
                    <p className="text-[10px] text-dark-500 uppercase mb-1">Ghi chú</p>
                    <p className="text-sm text-dark-300">{detailStudent.note}</p>
                  </div>
                )}

                {/* Enrolled Classes */}
                <div>
                  <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                    📚 Lớp đang học ({detailClasses.length})
                  </h3>
                  {detailClasses.length === 0 ? (
                    <p className="text-sm text-dark-500 bg-dark-800/30 rounded-xl p-4 text-center">Chưa đăng ký lớp nào</p>
                  ) : (
                    <div className="space-y-2">
                      {detailClasses.map(cls => (
                        <div key={cls._id} className="rounded-xl bg-dark-800/50 border border-dark-700/50 p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-medium text-white">{cls.name}</h4>
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary-500/15 text-primary-300">{cls.subject}</span>
                            </div>
                            <span className="text-xs text-accent-400 font-medium">{formatMoney(cls.tuitionFee)}/{cls.feeType === 'monthly' ? 'tháng' : 'buổi'}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1.5 text-xs text-dark-400">
                            <span>👨‍🏫 {cls.teacher?.fullName || '—'}</span>
                            <span>🚪 {cls.room?.name || '—'}</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {cls.schedule?.map((s, i) => (
                              <span key={i} className="px-2 py-0.5 rounded-md bg-dark-700/80 text-[10px] text-dark-300">
                                {dayNamesFull[s.dayOfWeek]} {s.startTime}-{s.endTime}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Fee Status */}
                <div>
                  <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                    💰 Học phí tháng {new Date().getMonth() + 1}
                  </h3>
                  {detailFees.length === 0 ? (
                    <p className="text-sm text-dark-500 bg-dark-800/30 rounded-xl p-4 text-center">Chưa có phiếu thu nào</p>
                  ) : (
                    <div className="space-y-2">
                      {detailFees.map(fee => (
                        <div key={fee._id} className="rounded-xl bg-dark-800/50 border border-dark-700/50 p-3 flex items-center justify-between">
                          <div>
                            <p className="text-sm text-white">{fee.class?.name || 'Lớp'}</p>
                            <p className="text-xs text-dark-400">Số tiền: {formatMoney(fee.amount)}</p>
                          </div>
                          <div className="text-right">
                            {fee.status === 'paid' ? (
                              <div>
                                <span className="px-2.5 py-1 rounded-lg bg-accent-500/15 text-accent-400 text-xs font-medium">✅ Đã đóng</span>
                                {fee.paidDate && <p className="text-[10px] text-dark-500 mt-1">{formatDate(fee.paidDate)}</p>}
                              </div>
                            ) : fee.status === 'overdue' ? (
                              <span className="px-2.5 py-1 rounded-lg bg-danger-500/15 text-danger-400 text-xs font-medium animate-pulse-dot">🔴 Quá hạn</span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-lg bg-warning-500/15 text-warning-400 text-xs font-medium">⏳ Chưa đóng</span>
                            )}
                          </div>
                        </div>
                      ))}
                      {/* Fee summary */}
                      <div className="rounded-xl bg-dark-800/80 p-3 flex items-center justify-between">
                        <span className="text-sm text-dark-300">Tổng học phí:</span>
                        <div className="text-right">
                          <p className="text-sm font-medium text-white">{formatMoney(detailFees.reduce((sum, f) => sum + (f.amount || 0), 0))}</p>
                          <p className="text-xs text-dark-500">
                            Đã đóng: <span className="text-accent-400">{formatMoney(detailFees.filter(f => f.status === 'paid').reduce((sum, f) => sum + (f.paidAmount || f.amount || 0), 0))}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Attendance Summary */}
                {detailAttendance && (
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                      📊 Chuyên cần
                    </h3>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-xl bg-dark-800/50 p-3 text-center">
                        <p className="text-lg font-bold text-white">{detailAttendance.totalSessions || 0}</p>
                        <p className="text-[10px] text-dark-400">Tổng buổi</p>
                      </div>
                      <div className="rounded-xl bg-accent-500/10 border border-accent-500/20 p-3 text-center">
                        <p className="text-lg font-bold text-accent-400">{detailAttendance.presentCount || 0}</p>
                        <p className="text-[10px] text-dark-400">Có mặt</p>
                      </div>
                      <div className="rounded-xl bg-danger-500/10 border border-danger-500/20 p-3 text-center">
                        <p className="text-lg font-bold text-danger-400">{detailAttendance.absentCount || 0}</p>
                        <p className="text-[10px] text-dark-400">Vắng</p>
                      </div>
                    </div>
                    {detailAttendance.totalSessions > 0 && (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs text-dark-400 mb-1">
                          <span>Tỷ lệ chuyên cần</span>
                          <span className="text-white font-medium">{detailAttendance.attendanceRate || Math.round((detailAttendance.presentCount / detailAttendance.totalSessions) * 100)}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-dark-700 overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-accent-500 to-primary-500 transition-all duration-700"
                            style={{ width: `${detailAttendance.attendanceRate || Math.round((detailAttendance.presentCount / detailAttendance.totalSessions) * 100)}%` }} />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Status actions */}
                {canManageStudents && (
                  <div className="pt-3 border-t border-white/5">
                    <h3 className="text-xs text-dark-500 uppercase mb-2">Thay đổi trạng thái</h3>
                    <div className="flex items-center gap-2">
                      {detailStudent.status !== 'active' && (
                        <button onClick={() => handleChangeStatus(detailStudent._id, 'active')}
                          className="px-3 py-1.5 rounded-lg bg-accent-500/15 text-accent-400 text-xs hover:bg-accent-500/25 transition-colors">
                          ✅ Kích hoạt lại
                        </button>
                      )}
                      {detailStudent.status === 'active' && (
                        <button onClick={() => handleChangeStatus(detailStudent._id, 'paused')}
                          className="px-3 py-1.5 rounded-lg bg-warning-500/15 text-warning-400 text-xs hover:bg-warning-500/25 transition-colors">
                          ⏸️ Tạm nghỉ
                        </button>
                      )}
                      {detailStudent.status !== 'inactive' && (
                        <button onClick={() => handleChangeStatus(detailStudent._id, 'inactive')}
                          className="px-3 py-1.5 rounded-lg bg-danger-500/15 text-danger-400 text-xs hover:bg-danger-500/25 transition-colors">
                          🛑 Đã nghỉ
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== ADD/EDIT MODAL ===== */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => { setShowFormModal(false); setEditStudent(null); }}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-semibold text-white mb-4">{editStudent ? 'Sửa thông tin học viên' : 'Thêm học viên mới'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-dark-300 mb-1">Họ tên *</label>
                <input type="text" value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Khối lớp *</label>
                  <select value={formData.grade} onChange={(e) => setFormData({ ...formData, grade: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500">
                    <option value={6}>Lớp 6</option><option value={7}>Lớp 7</option>
                    <option value={8}>Lớp 8</option><option value={9}>Lớp 9</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Trường</label>
                  <input type="text" value={formData.school} onChange={(e) => setFormData({ ...formData, school: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" placeholder="THCS..." />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-dark-300 mb-1">SĐT Phụ huynh *</label>
                  <input type="tel" value={formData.parentPhone} onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" required />
                </div>
                <div>
                  <label className="block text-sm text-dark-300 mb-1">SĐT Phụ huynh 2</label>
                  <input type="tel" value={formData.parentPhone2} onChange={(e) => setFormData({ ...formData, parentPhone2: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-dark-300 mb-1">Tên phụ huynh</label>
                <input type="text" value={formData.parentName} onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="block text-sm text-dark-300 mb-1">Ghi chú</label>
                <textarea value={formData.note} onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500 h-20 resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowFormModal(false); setEditStudent(null); }}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-dark-300 text-sm hover:bg-dark-700 transition-colors">Hủy</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors">
                  {editStudent ? 'Cập nhật' : 'Thêm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
