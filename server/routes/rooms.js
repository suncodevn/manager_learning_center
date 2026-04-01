const express = require('express');
const router = express.Router();
const Room = require('../models/Room');
const Class = require('../models/Class');
const { protect, checkBranchAccess, authorize } = require('../middleware/auth');

// GET /api/rooms?branch=xxx
router.get('/', protect, async (req, res) => {
  try {
    const { branch } = req.query;
    if (!branch) return res.status(400).json({ message: 'Thiếu tham số branch' });

    const rooms = await Room.find({ branch, isActive: true }).sort('name');
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// GET /api/rooms/board?branch=xxx&date=2026-03-31&slots=07:00-09:00,09:00-11:00,...
// Room board - realtime grid view
router.get('/board', protect, async (req, res) => {
  try {
    const { branch, date, slots } = req.query;
    if (!branch) return res.status(400).json({ message: 'Thiếu tham số branch' });

    const targetDate = date ? new Date(date) : new Date();
    const dayOfWeek = targetDate.getDay();

    const rooms = await Room.find({ branch, isActive: true }).sort('name');
    const classes = await Class.find({
      branch,
      status: 'active',
      'schedule.dayOfWeek': dayOfWeek
    }).populate('teacher', 'fullName').populate('students', '_id');

    // Parse time slots from query or use defaults
    let timeSlots;
    if (slots) {
      timeSlots = slots.split(',').map(s => {
        const [start, end] = s.split('-');
        const sH = start.replace(':00', 'h').replace(':30', 'h30');
        const eH = end.replace(':00', 'h').replace(':30', 'h30');
        return { label: `${sH}-${eH}`, start, end };
      });
    } else {
      timeSlots = [
        { label: '7h-9h', start: '07:00', end: '09:00' },
        { label: '9h-11h', start: '09:00', end: '11:00' },
        { label: '13h-15h', start: '13:00', end: '15:00' },
        { label: '15h-17h', start: '15:00', end: '17:00' },
        { label: '17h-19h', start: '17:00', end: '19:00' },
        { label: '19h-21h', start: '19:00', end: '21:00' }
      ];
    }

    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const isToday = targetDate.toDateString() === now.toDateString();

    const timeOverlap = (s1, e1, s2, e2) => s1 < e2 && s2 < e1;

    const board = rooms.map(room => {
      const slotResults = timeSlots.map(slot => {
        const classInSlot = classes.find(cls => {
          const usesRoom = cls.room.toString() === room._id.toString();
          const matchesTime = cls.schedule.some(s =>
            s.dayOfWeek === dayOfWeek &&
            timeOverlap(s.startTime, s.endTime, slot.start, slot.end)
          );
          return usesRoom && matchesTime;
        });

        let status = 'available';
        if (classInSlot) {
          if (isToday) {
            if (currentTime >= slot.start && currentTime < slot.end) {
              status = 'occupied';
            } else if (currentTime < slot.start) {
              const [slotH, slotM] = slot.start.split(':').map(Number);
              const [curH, curM] = currentTime.split(':').map(Number);
              const diffMinutes = (slotH * 60 + slotM) - (curH * 60 + curM);
              status = diffMinutes <= 30 ? 'upcoming' : 'scheduled';
            } else {
              status = 'completed';
            }
          } else {
            status = 'scheduled';
          }
        }

        const scheduleEntry = classInSlot?.schedule.find(s =>
          s.dayOfWeek === dayOfWeek && timeOverlap(s.startTime, s.endTime, slot.start, slot.end)
        );

        return {
          ...slot,
          status,
          class: classInSlot ? {
            id: classInSlot._id,
            name: classInSlot.name,
            teacher: classInSlot.teacher?.fullName || '',
            studentCount: classInSlot.students?.length || 0,
            maxStudents: classInSlot.maxStudents,
            time: scheduleEntry ? `${scheduleEntry.startTime}-${scheduleEntry.endTime}` : ''
          } : null
        };
      });

      return { id: room._id, name: room.name, capacity: room.capacity, slots: slotResults };
    });

    const totalRooms = rooms.length;
    const occupiedNow = board.filter(r => r.slots.some(s => s.status === 'occupied')).length;
    const upcomingNow = board.filter(r => r.slots.some(s => s.status === 'upcoming')).length;

    res.json({
      date: targetDate.toISOString().split('T')[0],
      dayOfWeek,
      timeSlots: timeSlots.map(s => s.label),
      board,
      summary: {
        total: totalRooms,
        available: totalRooms - occupiedNow,
        occupied: occupiedNow,
        upcoming: upcomingNow
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// POST /api/rooms
router.post('/', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const room = await Room.create(req.body);
    res.status(201).json(room);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi tạo phòng', error: error.message });
  }
});

// PUT /api/rooms/:id
router.put('/:id', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const room = await Room.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    });
    if (!room) return res.status(404).json({ message: 'Không tìm thấy phòng' });
    res.json(room);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi cập nhật', error: error.message });
  }
});

// DELETE /api/rooms/:id
router.delete('/:id', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    await Room.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Đã xóa phòng' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;
