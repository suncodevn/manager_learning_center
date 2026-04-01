'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { useRequirePermission } from '@/lib/permissions';

const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const dayNamesFull = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

const DEFAULT_TIME_SLOTS = [
  { label: '7h-9h', start: '07:00', end: '09:00' },
  { label: '9h-11h', start: '09:00', end: '11:00' },
  { label: '13h-15h', start: '13:00', end: '15:00' },
  { label: '15h-17h', start: '15:00', end: '17:00' },
  { label: '17h-19h', start: '17:00', end: '19:00' },
  { label: '19h-21h', start: '19:00', end: '21:00' }
];

const statusConfig = {
  available: { label: 'Trống', class: 'room-available', dot: 'bg-accent-500' },
  occupied: { label: 'Đang dùng', class: 'room-occupied', dot: 'bg-danger-500 animate-pulse-dot' },
  upcoming: { label: 'Sắp dùng', class: 'room-upcoming', dot: 'bg-warning-500 animate-pulse-dot' },
  scheduled: { label: 'Có lịch', class: 'room-scheduled', dot: 'bg-primary-500' },
  completed: { label: 'Đã xong', class: 'bg-dark-800/30 border border-dark-700/30', dot: 'bg-dark-500' },
};

const equipmentOptions = ['Bảng trắng', 'Máy chiếu', 'Điều hòa', 'Loa', 'Ti vi', 'Quạt'];

export default function RoomsPage() {
  const { id } = useParams();
  const { hasAccess, canEditRooms } = useRequirePermission('rooms');
  const [board, setBoard] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Time slot customization
  const [timeSlots, setTimeSlots] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('roomTimeSlots');
      return saved ? JSON.parse(saved) : DEFAULT_TIME_SLOTS;
    }
    return DEFAULT_TIME_SLOTS;
  });
  const [showTimeSlotModal, setShowTimeSlotModal] = useState(false);
  const [editingSlots, setEditingSlots] = useState([]);

  // Room add/edit
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState({ name: '', capacity: 30, equipment: [], description: '' });
  const [customEquipInput, setCustomEquipInput] = useState('');

  // Room detail
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailRoom, setDetailRoom] = useState(null);
  const [detailClasses, setDetailClasses] = useState([]);

  useEffect(() => { 
    loadData(); 
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, selectedDate, timeSlots]);

  const loadData = async () => {
    try {
      const slotsParam = timeSlots.map(s => `${s.start}-${s.end}`).join(',');
      const [boardData, roomsData] = await Promise.all([
        api.get(`/rooms/board?branch=${id}&date=${selectedDate}&slots=${slotsParam}`),
        api.get(`/rooms?branch=${id}`)
      ]);
      setBoard(boardData);
      setRooms(roomsData);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  // ===== TIME SLOT MANAGEMENT =====
  const openTimeSlotEditor = () => {
    setEditingSlots([...timeSlots]);
    setShowTimeSlotModal(true);
  };

  const addSlot = () => {
    setEditingSlots([...editingSlots, { label: '', start: '08:00', end: '10:00' }]);
  };

  const removeSlot = (idx) => {
    setEditingSlots(editingSlots.filter((_, i) => i !== idx));
  };

  const updateSlot = (idx, field, value) => {
    const updated = [...editingSlots];
    updated[idx] = { ...updated[idx], [field]: value };
    // Auto-generate label
    if (field === 'start' || field === 'end') {
      const s = field === 'start' ? value : updated[idx].start;
      const e = field === 'end' ? value : updated[idx].end;
      updated[idx].label = `${s.replace(':00', 'h').replace(':30', 'h30')}-${e.replace(':00', 'h').replace(':30', 'h30')}`;
    }
    setEditingSlots(updated);
  };

  const saveTimeSlots = () => {
    const sorted = [...editingSlots].sort((a, b) => a.start.localeCompare(b.start));
    setTimeSlots(sorted);
    localStorage.setItem('roomTimeSlots', JSON.stringify(sorted));
    setShowTimeSlotModal(false);
    loadData(); // Reload board with new slots
  };

  const resetTimeSlots = () => {
    setEditingSlots([...DEFAULT_TIME_SLOTS]);
  };

  // ===== ROOM CRUD =====
  const openAddRoom = () => {
    setEditingRoom(null);
    setRoomForm({ name: '', capacity: 30, equipment: [], description: '' });
    setCustomEquipInput('');
    setShowRoomModal(true);
  };

  const openEditRoom = (room) => {
    setEditingRoom(room);
    setRoomForm({
      name: room.name,
      capacity: room.capacity,
      equipment: room.equipment || [],
      description: room.description || ''
    });
    setCustomEquipInput('');
    setShowRoomModal(true);
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    try {
      if (editingRoom) {
        await api.put(`/rooms/${editingRoom._id}`, roomForm);
      } else {
        await api.post('/rooms', { ...roomForm, branch: id });
      }
      setShowRoomModal(false);
      loadData();
    } catch (err) { alert(err.message); }
  };

  const handleDeleteRoom = async (roomId) => {
    if (!confirm('Xác nhận xóa phòng này? Phòng đang có lịch dạy sẽ không bị ảnh hưởng.')) return;
    try {
      await api.delete(`/rooms/${roomId}`);
      loadData();
    } catch (err) { alert(err.message); }
  };

  // ===== ROOM DETAIL =====
  const openRoomDetail = async (room) => {
    setDetailRoom(room);
    try {
      // Get all classes that use this room
      const allClasses = await api.get(`/classes?branch=${id}&status=active`);
      const roomClasses = allClasses.filter(c => {
        const roomId = c.room?._id || c.room;
        return roomId === room._id || roomId === room.id;
      });
      setDetailClasses(roomClasses);
    } catch (err) { console.error(err); }
    setShowDetailModal(true);
  };

  const toggleEquipment = (eq) => {
    if (roomForm.equipment.includes(eq)) {
      setRoomForm({ ...roomForm, equipment: roomForm.equipment.filter(x => x !== eq) });
    } else {
      setRoomForm({ ...roomForm, equipment: [...roomForm.equipment, eq] });
    }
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
          <h1 className="text-2xl font-bold text-white">Phòng học</h1>
          <p className="text-dark-400 text-sm mt-1">Bảng phòng học theo thời gian thực</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500"
          />
          {canEditRooms && (
            <>
              <button onClick={openTimeSlotEditor}
                className="px-3 py-2 rounded-xl bg-dark-800 border border-dark-700 text-dark-300 text-sm hover:bg-dark-700 hover:text-white transition-colors flex items-center gap-1.5"
                title="Tùy chỉnh mốc thời gian">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Mốc giờ
              </button>
              <button onClick={openAddRoom}
                className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                Thêm phòng
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary */}
      {board && (
        <div className="flex items-center gap-6 text-sm flex-wrap">
          <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-accent-500" /> Trống: {board.summary.available}</span>
          <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-danger-500" /> Đang dùng: {board.summary.occupied}</span>
          <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-warning-500" /> Sắp dùng: {board.summary.upcoming}</span>
          <span className="text-dark-400 ml-auto">{dayNamesFull[board.dayOfWeek]}, {new Date(board.date).toLocaleDateString('vi-VN')}</span>
        </div>
      )}

      {/* Room Board Grid */}
      {board && board.board.length > 0 ? (
        <div className="glass rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left px-4 py-3 text-sm font-medium text-dark-300 w-40 sticky left-0 bg-dark-900/90 backdrop-blur z-10">Phòng</th>
                  {board.timeSlots.map(slot => (
                    <th key={slot} className="text-center px-2 py-3 text-sm font-medium text-dark-300 min-w-[130px]">{slot}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {board.board.map(room => {
                  const fullRoom = rooms.find(r => r._id === room.id);
                  return (
                    <tr key={room.id} className="border-b border-white/5 last:border-0 hover:bg-white/3">
                      {/* Room name - clickable for detail */}
                      <td className="px-4 py-3 sticky left-0 bg-dark-900/90 backdrop-blur z-10">
                        <button onClick={() => openRoomDetail({ ...room, ...fullRoom })} className="text-left group">
                          <p className="text-sm font-medium text-white group-hover:text-primary-300 transition-colors">{room.name}</p>
                          <p className="text-xs text-dark-500">{room.capacity} chỗ</p>
                        </button>
                      </td>
                      {room.slots.map((slot, i) => {
                        const config = statusConfig[slot.status] || statusConfig.available;
                        return (
                          <td key={i} className="px-2 py-2">
                            <div className={`rounded-lg p-2 text-center min-h-[68px] flex flex-col items-center justify-center cursor-default ${config.class} transition-all hover:scale-[1.02]`}>
                              <span className={`w-2 h-2 rounded-full ${config.dot} mb-1`} />
                              {slot.class ? (
                                <>
                                  <p className="text-xs font-semibold text-white">{slot.class.name}</p>
                                  <p className="text-[10px] text-dark-300">{slot.class.teacher}</p>
                                  <p className="text-[10px] text-dark-500">{slot.class.studentCount}/{slot.class.maxStudents} HS</p>
                                </>
                              ) : (
                                <p className="text-[10px] text-dark-500">{config.label}</p>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass rounded-2xl p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-dark-800 flex items-center justify-center">
            <svg className="w-8 h-8 text-dark-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
          </div>
          <p className="text-dark-400">Chưa có phòng nào. Nhấn &ldquo;Thêm phòng&rdquo; để bắt đầu.</p>
        </div>
      )}

      {/* Room List Cards */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-3">Danh sách phòng ({rooms.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map(room => (
            <div key={room._id} className="glass rounded-xl p-4 hover:bg-white/8 transition-all group">
              <div className="flex items-start justify-between mb-3">
                <button onClick={() => openRoomDetail(room)} className="text-left">
                  <h3 className="font-semibold text-white group-hover:text-primary-300 transition-colors">{room.name}</h3>
                  <p className="text-xs text-dark-400">{room.capacity} chỗ ngồi</p>
                </button>
                {canEditRooms && (
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEditRoom(room)} className="p-1.5 rounded-lg hover:bg-white/10 text-dark-400 hover:text-primary-400 transition-colors" title="Sửa">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button onClick={() => handleDeleteRoom(room._id)} className="p-1.5 rounded-lg hover:bg-danger-500/10 text-dark-400 hover:text-danger-400 transition-colors" title="Xóa">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                )}
              </div>
              {/* Equipment tags */}
              {room.equipment && room.equipment.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {room.equipment.map(eq => (
                    <span key={eq} className="px-2 py-0.5 rounded-md bg-dark-700/80 text-[10px] text-dark-300">{eq}</span>
                  ))}
                </div>
              )}
              {room.description && (
                <p className="text-xs text-dark-500 mt-2">{room.description}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ===== TIME SLOT EDITOR MODAL ===== */}
      {showTimeSlotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowTimeSlotModal(false)}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-lg mx-4 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-semibold text-white mb-1">Tùy chỉnh mốc thời gian</h2>
            <p className="text-sm text-dark-400 mb-4">Cài đặt các khung giờ hiển thị trên bảng phòng học</p>

            <div className="space-y-3 mb-4">
              {editingSlots.map((slot, idx) => (
                <div key={idx} className="flex items-center gap-2 p-3 rounded-xl bg-dark-800/50 border border-dark-700/50">
                  <span className="text-xs text-dark-500 w-6">{idx + 1}.</span>
                  <div className="flex-1 grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-dark-500 mb-0.5 block">Bắt đầu</label>
                      <input type="time" value={slot.start} onChange={e => updateSlot(idx, 'start', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" />
                    </div>
                    <div>
                      <label className="text-[10px] text-dark-500 mb-0.5 block">Kết thúc</label>
                      <input type="time" value={slot.end} onChange={e => updateSlot(idx, 'end', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" />
                    </div>
                  </div>
                  <div className="text-xs text-dark-400 w-20 text-center">{slot.label || '—'}</div>
                  <button onClick={() => removeSlot(idx)} className="p-1 text-dark-500 hover:text-danger-400 transition-colors" title="Xóa">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 mb-5">
              <button onClick={addSlot} className="px-3 py-1.5 rounded-lg bg-primary-500/15 text-primary-400 text-xs hover:bg-primary-500/25 transition-colors">
                + Thêm mốc giờ
              </button>
              <button onClick={resetTimeSlots} className="px-3 py-1.5 rounded-lg bg-dark-700 text-dark-300 text-xs hover:bg-dark-600 transition-colors">
                Đặt lại mặc định
              </button>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowTimeSlotModal(false)} className="flex-1 py-2.5 rounded-xl bg-dark-800 text-dark-300 text-sm hover:bg-dark-700 transition-colors">Hủy</button>
              <button onClick={saveTimeSlots} className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors">Lưu mốc giờ</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== ADD/EDIT ROOM MODAL ===== */}
      {showRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowRoomModal(false)}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-semibold text-white mb-4">{editingRoom ? 'Chỉnh sửa phòng học' : 'Thêm phòng học'}</h2>
            <form onSubmit={handleSaveRoom} className="space-y-4">
              <div>
                <label className="block text-sm text-dark-300 mb-1">Tên phòng *</label>
                <input type="text" value={roomForm.name} onChange={e => setRoomForm({ ...roomForm, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500"
                  placeholder="Ví dụ: Phòng 101" required />
              </div>
              <div>
                <label className="block text-sm text-dark-300 mb-1">Sức chứa (chỗ ngồi) *</label>
                <input type="number" value={roomForm.capacity} onChange={e => setRoomForm({ ...roomForm, capacity: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500"
                  min={1} required />
              </div>
              <div>
                <label className="block text-sm text-dark-300 mb-2">Trang thiết bị</label>
                {/* Quick select buttons */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {equipmentOptions.map(eq => {
                    const isSelected = roomForm.equipment.includes(eq);
                    return (
                      <button type="button" key={eq} onClick={() => toggleEquipment(eq)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-primary-500/20 border-2 border-primary-500/50 text-primary-300 shadow-sm shadow-primary-500/10'
                            : 'bg-dark-800 border border-dark-700 text-dark-400 hover:border-dark-500 hover:text-dark-200'
                        }`}>
                        <span className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[10px] ${
                          isSelected ? 'bg-primary-500 text-white' : 'bg-dark-700 border border-dark-600'
                        }`}>
                          {isSelected && '✓'}
                        </span>
                        {eq}
                      </button>
                    );
                  })}
                </div>
                {/* Custom equipment items already added */}
                {roomForm.equipment.filter(eq => !equipmentOptions.includes(eq)).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {roomForm.equipment.filter(eq => !equipmentOptions.includes(eq)).map(eq => (
                      <span key={eq} className="px-2.5 py-1 rounded-lg bg-accent-500/15 border border-accent-500/30 text-accent-400 text-xs flex items-center gap-1.5">
                        {eq}
                        <button type="button" onClick={() => toggleEquipment(eq)} className="hover:text-danger-400 transition-colors">✕</button>
                      </span>
                    ))}
                  </div>
                )}
                {/* Custom input */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customEquipInput}
                    onChange={e => setCustomEquipInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = customEquipInput.trim();
                        if (val && !roomForm.equipment.includes(val)) {
                          setRoomForm({ ...roomForm, equipment: [...roomForm.equipment, val] });
                          setCustomEquipInput('');
                        }
                      }
                    }}
                    className="flex-1 px-3 py-2 rounded-lg bg-dark-800 border border-dark-700 text-white text-sm placeholder-dark-500 focus:outline-none focus:border-primary-500"
                    placeholder="Nhập thiết bị khác + Enter"
                  />
                  <button type="button"
                    onClick={() => {
                      const val = customEquipInput.trim();
                      if (val && !roomForm.equipment.includes(val)) {
                        setRoomForm({ ...roomForm, equipment: [...roomForm.equipment, val] });
                        setCustomEquipInput('');
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-primary-500/15 text-primary-400 text-sm hover:bg-primary-500/25 transition-colors">
                    Thêm
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm text-dark-300 mb-1">Mô tả / Ghi chú</label>
                <textarea value={roomForm.description} onChange={e => setRoomForm({ ...roomForm, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500 h-20 resize-none"
                  placeholder="Vị trí, lưu ý đặc biệt..." />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowRoomModal(false)} className="flex-1 py-2.5 rounded-xl bg-dark-800 text-dark-300 text-sm hover:bg-dark-700 transition-colors">Hủy</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors">
                  {editingRoom ? 'Cập nhật' : 'Thêm phòng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== ROOM DETAIL MODAL ===== */}
      {showDetailModal && detailRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowDetailModal(false)}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-2xl mx-4 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {/* Room header */}
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">{detailRoom.name}</h2>
                <p className="text-dark-400 text-sm mt-1">Sức chứa: {detailRoom.capacity} chỗ</p>
              </div>
              <div className="flex items-center gap-2">
                {canEditRooms && (
                  <button onClick={() => { setShowDetailModal(false); openEditRoom(detailRoom); }}
                    className="px-3 py-1.5 rounded-lg bg-primary-500/15 text-primary-400 text-xs hover:bg-primary-500/25 transition-colors">
                    ✏️ Chỉnh sửa
                  </button>
                )}
                <button onClick={() => setShowDetailModal(false)} className="p-1.5 rounded-lg hover:bg-white/10 text-dark-400 hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>

            {/* Equipment */}
            {detailRoom.equipment && detailRoom.equipment.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-medium text-dark-300 mb-2">Trang thiết bị</h3>
                <div className="flex flex-wrap gap-2">
                  {detailRoom.equipment.map(eq => (
                    <span key={eq} className="px-3 py-1 rounded-lg bg-dark-800 border border-dark-700 text-sm text-dark-300">{eq}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            {detailRoom.description && (
              <div className="mb-6">
                <h3 className="text-sm font-medium text-dark-300 mb-2">Mô tả</h3>
                <p className="text-sm text-dark-400 bg-dark-800/50 rounded-xl p-3">{detailRoom.description}</p>
              </div>
            )}

            {/* Classes using this room */}
            <div>
              <h3 className="text-sm font-medium text-dark-300 mb-3">Lịch học tại phòng này ({detailClasses.length} lớp)</h3>
              {detailClasses.length === 0 ? (
                <p className="text-sm text-dark-500 bg-dark-800/50 rounded-xl p-4 text-center">Chưa có lớp nào sử dụng phòng này</p>
              ) : (
                <div className="space-y-3">
                  {detailClasses.map(cls => (
                    <div key={cls._id} className="rounded-xl bg-dark-800/50 border border-dark-700/50 p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-white">{cls.name}</h4>
                          <span className="px-2 py-0.5 rounded-md bg-primary-500/15 text-primary-300 text-xs">{cls.subject}</span>
                        </div>
                        <span className="text-xs text-dark-400">👥 {cls.students?.length || cls.studentCount || 0}/{cls.maxStudents}</span>
                      </div>
                      <p className="text-sm text-dark-400 mb-2">👨‍🏫 {cls.teacher?.fullName || 'N/A'}</p>
                      <div className="flex flex-wrap gap-2">
                        {cls.schedule?.map((s, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-lg bg-dark-700/80 text-xs text-dark-300">
                            📅 {dayNamesFull[s.dayOfWeek]} · {s.startTime} - {s.endTime}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Weekly timetable for this room */}
            {detailClasses.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-medium text-dark-300 mb-3">Lịch tuần</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr>
                        <th className="text-left px-2 py-2 text-dark-500">Giờ</th>
                        {[1, 2, 3, 4, 5, 6, 0].map(d => (
                          <th key={d} className="text-center px-2 py-2 text-dark-400">{dayNames[d]}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {timeSlots.map((slot, si) => (
                        <tr key={si} className="border-t border-dark-700/30">
                          <td className="px-2 py-2 text-dark-500 whitespace-nowrap">{slot.label}</td>
                          {[1, 2, 3, 4, 5, 6, 0].map(d => {
                            const cls = detailClasses.find(c =>
                              c.schedule?.some(s => s.dayOfWeek === d && s.startTime === slot.start)
                            );
                            return (
                              <td key={d} className="px-1 py-1">
                                {cls ? (
                                  <div className="rounded-lg bg-primary-500/15 border border-primary-500/20 p-1.5 text-center">
                                    <p className="font-medium text-primary-300">{cls.name}</p>
                                    <p className="text-dark-400 text-[10px]">{cls.teacher?.fullName}</p>
                                  </div>
                                ) : (
                                  <div className="rounded-lg bg-dark-800/30 p-1.5 text-center text-dark-600">—</div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
