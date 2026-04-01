const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const Fee = require('../models/Fee');
const { protect, authorize } = require('../middleware/auth');

// GET /api/students?branch=xxx&grade=7&status=active&search=nguyen
router.get('/', protect, async (req, res) => {
  try {
    const { branch, grade, status, search, page = 1, limit = 50 } = req.query;
    if (!branch) return res.status(400).json({ message: 'Thiếu tham số branch' });

    const query = { branch };

    if (grade) query.grade = Number(grade);
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { parentPhone: { $regex: search, $options: 'i' } },
        { school: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Student.countDocuments(query);
    const studentsRaw = await Student.find(query)
      .sort({ grade: 1, fullName: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    const studentIds = studentsRaw.map(s => s._id);
    const pendingFees = await Fee.aggregate([
      { $match: { student: { $in: studentIds }, status: { $ne: 'paid' } } },
      { $group: { _id: '$student', missingCount: { $sum: 1 }, totalMissing: { $sum: '$amount' } } }
    ]);
    const feeMap = pendingFees.reduce((acc, curr) => {
      acc[curr._id.toString()] = curr;
      return acc;
    }, {});

    const students = studentsRaw.map(s => ({
      ...s,
      feeDebt: feeMap[s._id.toString()] || null
    }));

    res.json({
      students,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// GET /api/students/stats?branch=xxx
router.get('/stats', protect, async (req, res) => {
  try {
    const { branch } = req.query;
    if (!branch) return res.status(400).json({ message: 'Thiếu tham số branch' });

    const stats = await Student.aggregate([
      { $match: { branch: require('mongoose').Types.ObjectId.createFromHexString(branch), status: 'active' } },
      { $group: { _id: '$grade', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    const total = stats.reduce((sum, s) => sum + s.count, 0);

    res.json({
      total,
      byGrade: stats.map(s => ({ grade: s._id, count: s.count }))
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// GET /api/students/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ message: 'Không tìm thấy học viên' });
    res.json(student);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// POST /api/students
router.post('/', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    const student = await Student.create(req.body);
    res.status(201).json(student);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi tạo học viên', error: error.message });
  }
});

// PUT /api/students/:id
router.put('/:id', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    });
    if (!student) return res.status(404).json({ message: 'Không tìm thấy học viên' });
    res.json(student);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi cập nhật', error: error.message });
  }
});

// DELETE /api/students/:id (soft delete)
router.delete('/:id', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    await Student.findByIdAndUpdate(req.params.id, { status: 'inactive' });
    res.json({ message: 'Đã xóa học viên' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;
