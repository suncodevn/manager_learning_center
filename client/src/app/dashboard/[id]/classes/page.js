'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { useRequirePermission } from '@/lib/permissions';

const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const subjectOptions = ['Toán', 'Văn', 'Anh Văn', 'Lý', 'Hóa', 'Sinh', 'Sử', 'Địa'];

export default function ClassesPage() {
  const { id } = useParams();
  const { hasAccess, canEditClasses } = useRequirePermission('classes');
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gradeFilter, setGradeFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '', grade: 6, subject: 'Toán', teacher: '', room: '',
    tuitionFee: 800000, feeType: 'monthly', maxStudents: 30,
    schedule: [{ dayOfWeek: 1, startTime: '17:00', endTime: '19:00' }]
  });

  useEffect(() => { loadData(); }, [id, gradeFilter]);

  const loadData = async () => {
    try {
      let url = `/classes?branch=${id}&status=active`;
      if (gradeFilter) url += `&grade=${gradeFilter}`;
      const [classData, teacherData, roomData] = await Promise.all([
        api.get(url),
        api.get(`/teachers?branch=${id}&status=active`),
        api.get(`/rooms?branch=${id}`)
      ]);
      setClasses(classData);
      setTeachers(teacherData);
      setRooms(roomData);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/classes', { ...formData, branch: id });
      setShowModal(false);
      loadData();
    } catch (err) { alert(err.message); }
  };

  const addScheduleSlot = () => {
    setFormData({ ...formData, schedule: [...formData.schedule, { dayOfWeek: 3, startTime: '17:00', endTime: '19:00' }] });
  };

  const removeScheduleSlot = (idx) => {
    setFormData({ ...formData, schedule: formData.schedule.filter((_, i) => i !== idx) });
  };

  const updateScheduleSlot = (idx, field, value) => {
    const updated = [...formData.schedule];
    updated[idx] = { ...updated[idx], [field]: field === 'dayOfWeek' ? Number(value) : value };
    setFormData({ ...formData, schedule: updated });
  };

  const formatMoney = (n) => n?.toLocaleString('vi-VN') + 'đ';

  if (!hasAccess) return null;

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Lớp học</h1>
          <p className="text-dark-400 text-sm mt-1">{classes.length} lớp đang hoạt động</p>
        </div>
        {canEditClasses && (
          <button onClick={() => setShowModal(true)}
            className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            Tạo lớp mới
          </button>
        )}
      </div>

      {/* Grade filter */}
      <div className="flex items-center gap-2">
        {['', 6, 7, 8, 9].map(g => (
          <button key={g} onClick={() => setGradeFilter(g ? String(g) : '')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${gradeFilter === String(g) || (!gradeFilter && g === '') ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30' : 'bg-dark-800 text-dark-400 border border-dark-700 hover:bg-dark-700'}`}>
            {g === '' ? 'Tất cả' : `Lớp ${g}`}
          </button>
        ))}
      </div>

      {/* Classes grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {classes.map(cls => (
          <div key={cls._id} className="glass rounded-2xl p-5 hover:bg-white/8 transition-all">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-lg font-semibold text-white">{cls.name}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-2 py-0.5 rounded-md bg-primary-500/15 text-primary-300 text-xs">{cls.subject}</span>
                  <span className="px-2 py-0.5 rounded-md bg-accent-500/15 text-accent-400 text-xs">Lớp {cls.grade}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-white">{formatMoney(cls.tuitionFee)}</p>
                <p className="text-xs text-dark-400">{cls.feeType === 'monthly' ? '/tháng' : '/buổi'}</p>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-dark-300">
                <span className="text-dark-500">👨‍🏫</span> {cls.teacher?.fullName || 'Chưa phân'}
              </div>
              <div className="flex items-center gap-2 text-dark-300">
                <span className="text-dark-500">🚪</span> {cls.room?.name || 'Chưa phân'} ({cls.room?.capacity || 0} chỗ)
              </div>
              <div className="flex items-center gap-2 text-dark-300">
                <span className="text-dark-500">📅</span>
                {cls.schedule?.map((s, i) => (
                  <span key={i} className="px-2 py-0.5 rounded-md bg-dark-800 text-xs">
                    {dayNames[s.dayOfWeek]} {s.startTime}-{s.endTime}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2 text-dark-300">
                <span className="text-dark-500">👥</span>
                <span>{cls.students?.length || 0}/{cls.maxStudents} học viên</span>
                {cls.students?.length >= cls.maxStudents * 0.9 && (
                  <span className="text-xs text-warning-400">⚠️ Sắp đầy</span>
                )}
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-3">
              <div className="w-full h-1.5 rounded-full bg-dark-700 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500 transition-all duration-500"
                  style={{ width: `${Math.min(((cls.students?.length || 0) / cls.maxStudents) * 100, 100)}%` }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Class Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowModal(false)}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-semibold text-white mb-4">Tạo lớp mới</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Tên lớp *</label>
                  <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" placeholder="Toán 6A" required />
                </div>
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Khối *</label>
                  <select value={formData.grade} onChange={e => setFormData({ ...formData, grade: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500">
                    <option value={6}>Lớp 6</option><option value={7}>Lớp 7</option>
                    <option value={8}>Lớp 8</option><option value={9}>Lớp 9</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Môn *</label>
                  <select value={formData.subject} onChange={e => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500">
                    {subjectOptions.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Sĩ số tối đa</label>
                  <input type="number" value={formData.maxStudents} onChange={e => setFormData({ ...formData, maxStudents: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" min={1} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Giáo viên *</label>
                  <select value={formData.teacher} onChange={e => setFormData({ ...formData, teacher: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" required>
                    <option value="">-- Chọn --</option>
                    {teachers.map(t => <option key={t._id} value={t._id}>{t.fullName} ({t.subjects.join(', ')})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Phòng *</label>
                  <select value={formData.room} onChange={e => setFormData({ ...formData, room: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" required>
                    <option value="">-- Chọn --</option>
                    {rooms.map(r => <option key={r._id} value={r._id}>{r.name} ({r.capacity} chỗ)</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Học phí *</label>
                  <input type="number" value={formData.tuitionFee} onChange={e => setFormData({ ...formData, tuitionFee: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" min={0} required />
                </div>
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Hình thức thu</label>
                  <select value={formData.feeType} onChange={e => setFormData({ ...formData, feeType: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500">
                    <option value="monthly">Cố định/tháng</option>
                    <option value="per_session">Theo buổi</option>
                  </select>
                </div>
              </div>

              {/* Schedule */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm text-dark-300">Lịch học *</label>
                  <button type="button" onClick={addScheduleSlot} className="text-xs text-primary-400 hover:text-primary-300">+ Thêm buổi</button>
                </div>
                <div className="space-y-2">
                  {formData.schedule.map((slot, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select value={slot.dayOfWeek} onChange={e => updateScheduleSlot(idx, 'dayOfWeek', e.target.value)}
                        className="px-3 py-2 rounded-lg bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500">
                        {dayNames.map((d, i) => <option key={i} value={i}>{d}</option>)}
                      </select>
                      <input type="time" value={slot.startTime} onChange={e => updateScheduleSlot(idx, 'startTime', e.target.value)}
                        className="px-3 py-2 rounded-lg bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" />
                      <span className="text-dark-500">→</span>
                      <input type="time" value={slot.endTime} onChange={e => updateScheduleSlot(idx, 'endTime', e.target.value)}
                        className="px-3 py-2 rounded-lg bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" />
                      {formData.schedule.length > 1 && (
                        <button type="button" onClick={() => removeScheduleSlot(idx)} className="p-1 text-danger-400 hover:text-danger-300">✕</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl bg-dark-800 text-dark-300 text-sm hover:bg-dark-700 transition-colors">Hủy</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors">Tạo lớp</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
