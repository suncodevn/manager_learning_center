const express = require('express');
const router = express.Router();
const Branch = require('../models/Branch');
const Room = require('../models/Room');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Class = require('../models/Class');
const { protect, authorize } = require('../middleware/auth');

// GET /api/branches - get branches user has access to
router.get('/', protect, async (req, res) => {
  try {
    let branches;
    if (req.user.role === 'admin') {
      branches = await Branch.find({ isActive: true });
    } else {
      const branchIds = req.user.assignedBranches.map(b => b._id || b);
      branches = await Branch.find({ _id: { $in: branchIds }, isActive: true });
    }

    // Attach summary stats for each branch
    const branchesWithStats = await Promise.all(
      branches.map(async (branch) => {
        const [studentCount, teacherCount, roomCount, classCount] = await Promise.all([
          Student.countDocuments({ branch: branch._id, status: 'active' }),
          Teacher.countDocuments({ branch: branch._id, status: 'active' }),
          Room.countDocuments({ branch: branch._id, isActive: true }),
          Class.countDocuments({ branch: branch._id, status: 'active' })
        ]);
        return {
          ...branch.toJSON(),
          stats: { studentCount, teacherCount, roomCount, classCount }
        };
      })
    );

    res.json(branchesWithStats);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// GET /api/branches/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.id);
    if (!branch) {
      return res.status(404).json({ message: 'Không tìm thấy cơ sở' });
    }
    res.json(branch);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// POST /api/branches
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const branch = await Branch.create(req.body);
    res.status(201).json(branch);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi tạo cơ sở', error: error.message });
  }
});

// PUT /api/branches/:id
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const branch = await Branch.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!branch) {
      return res.status(404).json({ message: 'Không tìm thấy cơ sở' });
    }
    res.json(branch);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi cập nhật', error: error.message });
  }
});

// DELETE /api/branches/:id
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const branch = await Branch.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!branch) {
      return res.status(404).json({ message: 'Không tìm thấy cơ sở' });
    }
    res.json({ message: 'Đã xóa cơ sở' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;
