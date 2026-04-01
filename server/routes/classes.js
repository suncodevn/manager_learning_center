const express = require('express');
const router = express.Router();
const Class = require('../models/Class');
const { protect, authorize } = require('../middleware/auth');

// GET /api/classes?branch=xxx&grade=7
router.get('/', protect, async (req, res) => {
  try {
    const { branch, grade, status } = req.query;
    if (!branch) return res.status(400).json({ message: 'Thiếu tham số branch' });

    const query = { branch };
    if (grade) query.grade = Number(grade);
    if (status) query.status = status;

    if (req.user.role === 'teacher') {
      const teacher = await require('../models/Teacher').findOne({ user: req.user._id });
      if (!teacher) return res.json([]);
      query.teacher = teacher._id;
    }

    const classes = await Class.find(query)
      .populate('teacher', 'fullName phone subjects')
      .populate('room', 'name capacity')
      .populate('students', 'fullName grade')
      .sort({ grade: 1, name: 1 });

    res.json(classes);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// GET /api/classes/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const cls = await Class.findById(req.params.id)
      .populate('teacher', 'fullName phone subjects')
      .populate('room', 'name capacity')
      .populate('students', 'fullName grade school parentPhone status');
    if (!cls) return res.status(404).json({ message: 'Không tìm thấy lớp học' });
    res.json(cls);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// POST /api/classes
router.post('/', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    // Check schedule conflicts
    const { branch, room, teacher, schedule } = req.body;

    for (const slot of schedule) {
      // Check room conflict
      const roomConflict = await Class.findOne({
        branch,
        room,
        status: 'active',
        'schedule.dayOfWeek': slot.dayOfWeek,
        'schedule.startTime': slot.startTime
      });

      if (roomConflict) {
        return res.status(400).json({
          message: `Xung đột phòng: ${roomConflict.name} đã sử dụng phòng này vào khung giờ ${slot.startTime}-${slot.endTime}`
        });
      }

      // Check teacher conflict
      const teacherConflict = await Class.findOne({
        branch,
        teacher,
        status: 'active',
        'schedule.dayOfWeek': slot.dayOfWeek,
        'schedule.startTime': slot.startTime
      });

      if (teacherConflict) {
        return res.status(400).json({
          message: `Xung đột giáo viên: Giáo viên đã dạy lớp ${teacherConflict.name} vào khung giờ ${slot.startTime}-${slot.endTime}`
        });
      }
    }

    const cls = await Class.create(req.body);
    const populated = await Class.findById(cls._id)
      .populate('teacher', 'fullName')
      .populate('room', 'name capacity');

    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi tạo lớp', error: error.message });
  }
});

// PUT /api/classes/:id
router.put('/:id', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    const cls = await Class.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    })
      .populate('teacher', 'fullName')
      .populate('room', 'name capacity');
    if (!cls) return res.status(404).json({ message: 'Không tìm thấy lớp học' });
    res.json(cls);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi cập nhật', error: error.message });
  }
});

// POST /api/classes/:id/students - add student to class
router.post('/:id/students', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    const cls = await Class.findById(req.params.id);
    if (!cls) return res.status(404).json({ message: 'Không tìm thấy lớp học' });

    const { studentId } = req.body;
    if (cls.students.includes(studentId)) {
      return res.status(400).json({ message: 'Học viên đã có trong lớp' });
    }

    if (cls.students.length >= cls.maxStudents) {
      return res.status(400).json({ message: 'Lớp đã đầy' });
    }

    cls.students.push(studentId);
    await cls.save();

    res.json({ message: 'Đã thêm học viên vào lớp', studentCount: cls.students.length });
  } catch (error) {
    res.status(400).json({ message: 'Lỗi thêm học viên', error: error.message });
  }
});

// DELETE /api/classes/:id/students/:studentId - remove student from class
router.delete('/:id/students/:studentId', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    const cls = await Class.findById(req.params.id);
    if (!cls) return res.status(404).json({ message: 'Không tìm thấy lớp học' });

    cls.students = cls.students.filter(s => s.toString() !== req.params.studentId);
    await cls.save();

    res.json({ message: 'Đã xóa học viên khỏi lớp', studentCount: cls.students.length });
  } catch (error) {
    res.status(400).json({ message: 'Lỗi xóa học viên', error: error.message });
  }
});

// DELETE /api/classes/:id
router.delete('/:id', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    await Class.findByIdAndUpdate(req.params.id, { status: 'completed' });
    res.json({ message: 'Đã xóa lớp học' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;
