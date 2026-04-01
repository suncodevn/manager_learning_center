'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { useRequirePermission } from '@/lib/permissions';

export default function AttendancePage() {
  const { id } = useParams();
  const { hasAccess } = useRequirePermission('attendance');
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadClasses(); }, [id]);

  const loadClasses = async () => {
    try {
      const data = await api.get(`/classes?branch=${id}&status=active`);
      setClasses(data);
      if (data.length > 0) {
        setSelectedClass(data[0]);
        loadAttendance(data[0]._id);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const loadAttendance = async (classId, date) => {
    const d = date || selectedDate;
    try {
      const existing = await api.get(`/attendance?class=${classId}&date=${d}`);
      const cls = classes.find(c => c._id === classId) || selectedClass;

      if (existing.length > 0 && existing[0].records) {
        setRecords(existing[0].records.map(r => ({
          student: r.student._id || r.student,
          studentName: r.student.fullName || '',
          present: r.present,
          note: r.note || ''
        })));
      } else if (cls?.students) {
        // Default: all present
        setRecords(cls.students.map(s => ({
          student: s._id || s,
          studentName: s.fullName || '',
          present: true,
          note: ''
        })));
      }
    } catch (err) { console.error(err); }
  };

  const handleClassChange = (classId) => {
    const cls = classes.find(c => c._id === classId);
    setSelectedClass(cls);
    if (cls) loadAttendance(cls._id, selectedDate);
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    if (selectedClass) loadAttendance(selectedClass._id, date);
  };

  const togglePresent = (index) => {
    const updated = [...records];
    updated[index].present = !updated[index].present;
    setRecords(updated);
  };

  const updateNote = (index, note) => {
    const updated = [...records];
    updated[index].note = note;
    setRecords(updated);
  };

  const handleSave = async () => {
    if (!selectedClass) return;
    setSaving(true);
    try {
      await api.post('/attendance', {
        classId: selectedClass._id,
        date: selectedDate,
        records: records.map(r => ({
          student: r.student,
          present: r.present,
          note: r.note
        }))
      });
      alert('Đã lưu điểm danh!');
    } catch (err) { alert(err.message); }
    finally { setSaving(false); }
  };

  const presentCount = records.filter(r => r.present).length;
  const absentCount = records.length - presentCount;

  if (!hasAccess) return null;

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Điểm danh</h1>
        <p className="text-dark-400 text-sm mt-1">Điểm danh 1 chạm — click vào để đánh dấu vắng</p>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-4 flex-wrap">
        <select value={selectedClass?._id || ''} onChange={e => handleClassChange(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500 min-w-[200px]">
          {classes.map(c => (
            <option key={c._id} value={c._id}>{c.name} - {c.teacher?.fullName}</option>
          ))}
        </select>
        <input type="date" value={selectedDate} onChange={e => handleDateChange(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" />

        <div className="flex items-center gap-4 ml-auto text-sm">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-500" /> Có mặt: {presentCount}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-danger-500" /> Vắng: {absentCount}
          </span>
        </div>
      </div>

      {/* Class info banner */}
      {selectedClass && (
        <div className="glass rounded-xl px-5 py-3 flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <span className="text-white font-medium">{selectedClass.name}</span>
            <span className="text-dark-400">👨‍🏫 {selectedClass.teacher?.fullName}</span>
            <span className="text-dark-400">🚪 {selectedClass.room?.name}</span>
          </div>
          <span className="text-dark-400">👥 {records.length} học viên</span>
        </div>
      )}

      {/* Attendance Table */}
      {records.length > 0 ? (
        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase w-12">#</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Họ tên</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-dark-400 uppercase w-24">Có mặt</th>
                <th className="text-center px-4 py-3 text-xs font-medium text-dark-400 uppercase w-24">Vắng</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r, idx) => (
                <tr key={r.student} className={`border-b border-white/5 last:border-0 transition-colors ${!r.present ? 'bg-danger-500/5' : 'hover:bg-white/3'}`}>
                  <td className="px-4 py-3 text-sm text-dark-400">{idx + 1}</td>
                  <td className="px-4 py-3 text-sm font-medium text-white">{r.studentName}</td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => togglePresent(idx)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${r.present ? 'bg-accent-500/20 text-accent-400 hover:bg-accent-500/30' : 'bg-dark-700 text-dark-500 hover:bg-dark-600'}`}>
                      {r.present ? '✓' : ''}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => togglePresent(idx)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${!r.present ? 'bg-danger-500/20 text-danger-400 hover:bg-danger-500/30' : 'bg-dark-700 text-dark-500 hover:bg-dark-600'}`}>
                      {!r.present ? '✕' : ''}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    {!r.present && (
                      <select value={r.note} onChange={e => updateNote(idx, e.target.value)}
                        className="px-2 py-1 rounded-lg bg-dark-800 border border-dark-700 text-sm text-dark-300 focus:outline-none focus:border-primary-500">
                        <option value="">--</option>
                        <option value="Có phép">Có phép</option>
                        <option value="Không phép">Không phép</option>
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Save button */}
          <div className="px-4 py-4 border-t border-white/5 flex items-center justify-between">
            <p className="text-sm text-dark-400">
              Có mặt: <span className="text-accent-400 font-medium">{presentCount}/{records.length}</span>
              {absentCount > 0 && <> · Vắng: <span className="text-danger-400 font-medium">{absentCount}</span></>}
            </p>
            <button onClick={handleSave} disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2">
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : '💾'}
              {saving ? 'Đang lưu...' : 'Lưu điểm danh'}
            </button>
          </div>
        </div>
      ) : (
        <div className="glass rounded-2xl p-12 text-center">
          <p className="text-dark-400">Chọn lớp để bắt đầu điểm danh</p>
        </div>
      )}
    </div>
  );
}
