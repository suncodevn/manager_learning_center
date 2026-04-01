const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const { protect } = require('../middleware/auth');

// GET /api/attendance?class=xxx&date=2026-03-31
router.get('/', protect, async (req, res) => {
  try {
    const { class: classId, date, month, year } = req.query;
    if (!classId) return res.status(400).json({ message: 'Thiếu tham số class' });

    const query = { class: classId };

    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const nextDay = new Date(d);
      nextDay.setDate(nextDay.getDate() + 1);
      query.date = { $gte: d, $lt: nextDay };
    } else if (month && year) {
      const startOfMonth = new Date(year, month - 1, 1);
      const endOfMonth = new Date(year, month, 0, 23, 59, 59);
      query.date = { $gte: startOfMonth, $lte: endOfMonth };
    }

    const attendance = await Attendance.find(query)
      .populate('records.student', 'fullName grade')
      .sort('-date');

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// POST /api/attendance - create or update attendance for a class on a date
router.post('/', protect, async (req, res) => {
  try {
    const { classId, date, records } = req.body;

    const d = new Date(date);
    d.setHours(0, 0, 0, 0);

    // Upsert: create or update
    const attendance = await Attendance.findOneAndUpdate(
      { class: classId, date: d },
      {
        class: classId,
        date: d,
        records,
        createdBy: req.user._id
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.json(attendance);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi điểm danh', error: error.message });
  }
});

// GET /api/attendance/student/:studentId?month=3&year=2026
// Student attendance history
router.get('/student/:studentId', protect, async (req, res) => {
  try {
    const { studentId } = req.params;
    const { month, year } = req.query;

    const matchStage = {
      'records.student': require('mongoose').Types.ObjectId.createFromHexString(studentId)
    };

    if (month && year) {
      const startOfMonth = new Date(year, month - 1, 1);
      const endOfMonth = new Date(year, month, 0, 23, 59, 59);
      matchStage.date = { $gte: startOfMonth, $lte: endOfMonth };
    }

    const records = await Attendance.find(matchStage)
      .populate('class', 'name subject')
      .sort('-date');

    // Extract this student's records
    const studentRecords = records.map(att => {
      const rec = att.records.find(r => r.student.toString() === studentId);
      return {
        date: att.date,
        class: att.class,
        present: rec?.present ?? true,
        note: rec?.note || ''
      };
    });

    const totalSessions = studentRecords.length;
    const attended = studentRecords.filter(r => r.present).length;
    const absent = totalSessions - attended;

    res.json({
      records: studentRecords,
      stats: {
        total: totalSessions,
        attended,
        absent,
        rate: totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 0
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;
