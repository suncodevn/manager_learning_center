const express = require('express');
const router = express.Router();
const Fee = require('../models/Fee');
const Expense = require('../models/Expense');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const { protect, authorize } = require('../middleware/auth');

// ===== FEES (THU) =====

// POST /api/finance/fees/generate
router.post('/fees/generate', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    const { branch, month, year } = req.body;
    if (!branch || !month || !year) return res.status(400).json({ message: 'Thiếu tham số' });

    const classes = await Class.find({ branch, status: 'active' });
    let createdCount = 0;

    for (const cls of classes) {
      if (!cls.students || cls.students.length === 0) continue;

      let totalSessions = 0;
      let attendanceMap = {};

      if (cls.feeType === 'per_session') {
        const startOfMonth = new Date(year, month - 1, 1);
        const endOfMonth = new Date(year, month, 0, 23, 59, 59);
        const attendances = await Attendance.find({
          class: cls._id,
          date: { $gte: startOfMonth, $lte: endOfMonth }
        });

        totalSessions = attendances.length;
        attendances.forEach(att => {
          att.records.forEach(r => {
            if (r.present) {
              if (!attendanceMap[r.student]) attendanceMap[r.student] = 0;
              attendanceMap[r.student]++;
            }
          });
        });
      }

      for (const studentId of cls.students) {
        const exists = await Fee.findOne({
          branch, class: cls._id, student: studentId, month, year
        });

        if (!exists) {
          let amount = cls.tuitionFee;
          let attendedSessions = 0;

          if (cls.feeType === 'per_session') {
            attendedSessions = attendanceMap[studentId] || 0;
            amount = attendedSessions * cls.tuitionFee;
          }

          // If monthly fee or (per session and attended > 0)
          if (amount > 0) {
            await Fee.create({
              branch,
              student: studentId,
              class: cls._id,
              month, year,
              amount,
              totalSessions,
              attendedSessions,
              createdBy: req.user._id
            });
            createdCount++;
          }
        }
      }
    }

    res.json({ message: 'Đã phát sinh học phí', createdCount });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi phát sinh học phí', error: error.message });
  }
});

// GET /api/finance/fees?branch=xxx&month=3&year=2026&status=pending
router.get('/fees', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    const { branch, month, year, status, studentId } = req.query;
    if (!branch) return res.status(400).json({ message: 'Thiếu tham số branch' });

    const query = { branch };
    if (month) query.month = Number(month);
    if (year) query.year = Number(year);
    if (status) query.status = status;
    if (studentId) query.student = studentId;

    const fees = await Fee.find(query)
      .populate('student', 'fullName grade parentPhone')
      .populate('class', 'name subject')
      .sort({ status: 1, 'student.fullName': 1 });

    // Summary
    const totalAmount = fees.reduce((sum, f) => sum + f.amount, 0);
    const paidAmount = fees.filter(f => f.status === 'paid').reduce((sum, f) => sum + f.paidAmount, 0);
    const pendingAmount = fees.filter(f => f.status !== 'paid').reduce((sum, f) => sum + f.amount, 0);

    res.json({
      fees,
      summary: { totalAmount, paidAmount, pendingAmount, count: fees.length }
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// POST /api/finance/fees
router.post('/fees', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    const fee = await Fee.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json(fee);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi tạo phiếu thu', error: error.message });
  }
});

// PUT /api/finance/fees/:id/pay - Mark as paid
router.put('/fees/:id/pay', protect, authorize('admin', 'manager', 'staff'), async (req, res) => {
  try {
    const fee = await Fee.findByIdAndUpdate(req.params.id, {
      status: 'paid',
      paidDate: new Date(),
      paidAmount: req.body.paidAmount || 0,
      note: req.body.note || ''
    }, { new: true });
    if (!fee) return res.status(404).json({ message: 'Không tìm thấy phiếu thu' });
    res.json(fee);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi cập nhật', error: error.message });
  }
});

// ===== EXPENSES (CHI) =====

// GET /api/finance/expenses?branch=xxx&month=3&year=2026
router.get('/expenses', protect, async (req, res) => {
  try {
    const { branch, month, year, category } = req.query;
    if (!branch) return res.status(400).json({ message: 'Thiếu tham số branch' });

    const query = { branch };
    if (category) query.category = category;

    if (month && year) {
      const startOfMonth = new Date(year, month - 1, 1);
      const endOfMonth = new Date(year, month, 0, 23, 59, 59);
      query.date = { $gte: startOfMonth, $lte: endOfMonth };
    }

    const expenses = await Expense.find(query).sort('-date');
    const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0);

    // Group by category
    const byCategory = expenses.reduce((acc, e) => {
      if (!acc[e.category]) acc[e.category] = 0;
      acc[e.category] += e.amount;
      return acc;
    }, {});

    res.json({
      expenses,
      summary: { totalAmount, count: expenses.length, byCategory },
      categoryLabels: Expense.getCategoryLabels()
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// POST /api/finance/expenses
router.post('/expenses', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const expense = await Expense.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json(expense);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi tạo khoản chi', error: error.message });
  }
});

// PUT /api/finance/expenses/:id
router.put('/expenses/:id', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!expense) return res.status(404).json({ message: 'Không tìm thấy khoản chi' });
    res.json(expense);
  } catch (error) {
    res.status(400).json({ message: 'Lỗi cập nhật', error: error.message });
  }
});

// DELETE /api/finance/expenses/:id
router.delete('/expenses/:id', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: 'Đã xóa khoản chi' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// ===== REPORT =====

// GET /api/finance/report?branch=xxx&month=3&year=2026
router.get('/report', protect, async (req, res) => {
  try {
    const { branch, month, year } = req.query;
    if (!branch || !month || !year) {
      return res.status(400).json({ message: 'Thiếu tham số branch, month, year' });
    }

    const m = Number(month);
    const y = Number(year);
    const startOfMonth = new Date(y, m - 1, 1);
    const endOfMonth = new Date(y, m, 0, 23, 59, 59);

    // Revenue
    const fees = await Fee.find({
      branch,
      month: m,
      year: y,
      status: 'paid'
    });
    const totalRevenue = fees.reduce((sum, f) => sum + f.paidAmount, 0);

    // Expenses
    const expenses = await Expense.find({
      branch,
      date: { $gte: startOfMonth, $lte: endOfMonth }
    });
    const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);

    // By category
    const expenseByCategory = {};
    const labels = Expense.getCategoryLabels();
    expenses.forEach(e => {
      const label = labels[e.category] || e.category;
      if (!expenseByCategory[label]) expenseByCategory[label] = 0;
      expenseByCategory[label] += e.amount;
    });

    res.json({
      month: m,
      year: y,
      revenue: totalRevenue,
      expense: totalExpense,
      profit: totalRevenue - totalExpense,
      expenseByCategory,
      feeCount: fees.length,
      expenseCount: expenses.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;
