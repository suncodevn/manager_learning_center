const express = require('express');
const router = express.Router();
const Teacher = require('../models/Teacher');
const User = require('../models/User');
const Class = require('../models/Class');
const { protect, authorize } = require('../middleware/auth');

// GET /api/teachers?branch=xxx&status=active&search=nguyen
router.get('/', protect, async (req, res) => {
  try {
    const { branch, status, search } = req.query;
    if (!branch) return res.status(400).json({ message: 'Thiếu tham số branch' });

    const query = { branch };
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { subjects: { $regex: search, $options: 'i' } }
      ];
    }

    const teachers = await Teacher.find(query).populate('user', 'username isActive').sort('fullName');
    res.json(teachers);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// GET /api/teachers/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id).populate('user', 'username isActive');
    if (!teacher) return res.status(404).json({ message: 'Không tìm thấy giáo viên' });
    res.json(teacher);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// GET /api/teachers/:id/classes - get all classes a teacher is teaching
router.get('/:id/classes', protect, async (req, res) => {
  try {
    const classes = await Class.find({ teacher: req.params.id, status: 'active' })
      .populate('room', 'name')
      .populate('students', '_id')
      .sort('name');
    res.json(classes);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// POST /api/teachers
router.post('/', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const teacher = await Teacher.create(req.body);
    res.status(201).json(teacher);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi tạo giáo viên', error: error.message });
  }
});

// POST /api/teachers/:id/create-account - Create user account for teacher
router.post('/:id/create-account', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) return res.status(404).json({ message: 'Không tìm thấy giáo viên' });

    if (teacher.user) {
      return res.status(400).json({ message: 'Giáo viên này đã có tài khoản' });
    }

    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập tên đăng nhập và mật khẩu' });
    }

    // Check if username already taken
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: 'Tên đăng nhập đã tồn tại' });
    }

    // Create user account with teacher role
    const user = await User.create({
      username,
      password,
      fullName: teacher.fullName,
      phone: teacher.phone,
      role: 'teacher',
      assignedBranches: [teacher.branch]
    });

    // Link user to teacher
    teacher.user = user._id;
    await teacher.save();

    res.status(201).json({
      message: 'Tạo tài khoản thành công',
      user: { id: user._id, username: user.username, role: user.role }
    });
  } catch (error) {
    res.status(400).json({ message: 'Lỗi tạo tài khoản', error: error.message });
  }
});

// POST /api/teachers/:id/reset-password - Reset teacher account password
router.post('/:id/reset-password', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher || !teacher.user) {
      return res.status(404).json({ message: 'Giáo viên chưa có tài khoản' });
    }

    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }

    const user = await User.findById(teacher.user);
    user.password = newPassword;
    await user.save();

    res.json({ message: 'Đặt lại mật khẩu thành công' });
  } catch (error) {
    res.status(400).json({ message: 'Lỗi đặt lại mật khẩu', error: error.message });
  }
});

// PUT /api/teachers/:id
router.put('/:id', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const teacher = await Teacher.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    }).populate('user', 'username isActive');
    if (!teacher) return res.status(404).json({ message: 'Không tìm thấy giáo viên' });
    res.json(teacher);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi cập nhật', error: error.message });
  }
});

// DELETE /api/teachers/:id (soft delete)
router.delete('/:id', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    await Teacher.findByIdAndUpdate(req.params.id, { status: 'inactive' });
    res.json({ message: 'Đã xóa giáo viên' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;

