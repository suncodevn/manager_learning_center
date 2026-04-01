const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Class = require('../models/Class');
const Room = require('../models/Room');
const Fee = require('../models/Fee');
const Expense = require('../models/Expense');
const Attendance = require('../models/Attendance');
const { protect } = require('../middleware/auth');

// GET /api/dashboard/:branchId
router.get('/:branchId', protect, async (req, res) => {
  try {
    const { branchId } = req.params;
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Counts
    const [studentCount, teacherCount, roomCount, activeClasses] = await Promise.all([
      Student.countDocuments({ branch: branchId, status: 'active' }),
      Teacher.countDocuments({ branch: branchId, status: 'active' }),
      Room.countDocuments({ branch: branchId, isActive: true }),
      Class.countDocuments({ branch: branchId, status: 'active' })
    ]);

    // Students by grade
    const studentsByGrade = await Student.aggregate([
      { $match: { branch: require('mongoose').Types.ObjectId.createFromHexString(branchId), status: 'active' } },
      { $group: { _id: '$grade', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    // If teacher, find teacher ID for filtering
    let teacherId = null;
    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: req.user._id });
      if (teacher) teacherId = teacher._id;
    }

    // Today's classes
    const dayOfWeek = now.getDay();
    const todayClassQuery = {
      branch: branchId,
      status: 'active',
      'schedule.dayOfWeek': dayOfWeek
    };
    if (teacherId) todayClassQuery.teacher = teacherId;

    const todayClasses = await Class.find(todayClassQuery)
      .populate('teacher', 'fullName')
      .populate('room', 'name')
      .populate('students', '_id');

    // Financial summary this month
    const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
    const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);

    let monthRevenue = 0, monthExpenseTotal = 0, pendingFees = [];
    let revenueHistory = [];
    let enrollmentHistory = [];
    
    if (req.user.role === 'admin' || req.user.role === 'manager') {
      const [feesPaid, feesAll, monthExpenses] = await Promise.all([
        Fee.find({ branch: branchId, month: currentMonth, year: currentYear, status: 'paid' }),
        Fee.find({ branch: branchId, month: currentMonth, year: currentYear }),
        Expense.find({ branch: branchId, date: { $gte: startOfMonth, $lte: endOfMonth } })
      ]);

      monthRevenue = feesPaid.reduce((sum, f) => sum + f.paidAmount, 0);
      monthExpenseTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
      pendingFees = feesAll.filter(f => f.status !== 'paid');

      // 6 month Revenue History
      for (let i = 5; i >= 0; i--) {
        const d = new Date(currentYear, currentMonth - 1 - i, 1);
        const m = d.getMonth() + 1;
        const y = d.getFullYear();
        const startH = new Date(y, m - 1, 1);
        const endH = new Date(y, m, 0, 23, 59, 59);
        
        const [pastFees, pastExp] = await Promise.all([
          Fee.find({ branch: branchId, month: m, year: y, status: 'paid' }),
          Expense.find({ branch: branchId, date: { $gte: startH, $lte: endH } })
        ]);
        
        const rev = pastFees.reduce((sum, f) => sum + f.paidAmount, 0);
        const exp = pastExp.reduce((sum, e) => sum + e.amount, 0);
        
        revenueHistory.push({
          month: `T${m}/${y.toString().slice(2)}`,
          revenue: rev,
          expense: exp,
          profit: rev - exp
        });
      }

      // 6 month Enrollment History
      for (let i = 5; i >= 0; i--) {
        const d = new Date(currentYear, currentMonth - 1 - i, 1);
        const m = d.getMonth() + 1;
        const y = d.getFullYear();
        const startH = new Date(y, m - 1, 1);
        const endH = new Date(y, m, 0, 23, 59, 59);
        
        const newStudentsCount = await Student.countDocuments({
          branch: branchId, 
          enrollDate: { $gte: startH, $lte: endH }
        });
        
        enrollmentHistory.push({
          month: `T${m}/${y.toString().slice(2)}`,
          count: newStudentsCount
        });
      }
    }

    // Prepare advanced charts
    let expensesByCategory = [];
    let feeCollection = { expected: 0, collected: 0, percentage: 0 };
    
    if (req.user.role === 'admin' || req.user.role === 'manager') {
      const expenses = await Expense.aggregate([
        { $match: { branch: require('mongoose').Types.ObjectId.createFromHexString(branchId), date: { $gte: startOfMonth, $lte: endOfMonth } } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } }
      ]);
      expensesByCategory = expenses.map(e => ({ category: e._id, total: e.total }));

      const fees = await Fee.find({ branch: branchId, month: currentMonth, year: currentYear });
      const expected = fees.reduce((sum, f) => sum + (f.amount || 0), 0);
      const collected = fees.reduce((sum, f) => sum + (f.paidAmount || 0), 0);
      feeCollection = {
        expected,
        collected,
        percentage: expected > 0 ? Math.round((collected / expected) * 100) : 0
      };
    }

    // Warnings
    const warnings = [];

    // Classes near full capacity
    const nearFullClasses = todayClasses.filter(c =>
      c.students && c.students.length >= c.maxStudents * 0.9
    );
    nearFullClasses.forEach(c => {
      warnings.push({
        type: 'capacity',
        message: `Lớp ${c.name}: Sĩ số ${c.students.length}/${c.maxStudents} - Sắp đầy`
      });
    });

    // Pending fees
    if (pendingFees.length > 0) {
      warnings.push({
        type: 'fee',
        message: `${pendingFees.length} học viên chưa đóng học phí tháng ${currentMonth}`
      });
    }

    res.json({
      counts: {
        students: studentCount,
        teachers: teacherCount,
        rooms: roomCount,
        classes: activeClasses
      },
      charts: {
        revenueHistory,
        enrollmentHistory,
        expensesByCategory,
        feeCollection
      },
      studentsByGrade: studentsByGrade.map(s => ({ grade: s._id, count: s.count })),
      todayClasses: todayClasses.map(c => ({
        id: c._id,
        name: c.name,
        subject: c.subject,
        teacher: c.teacher?.fullName || '',
        room: c.room?.name || '',
        schedule: c.schedule.filter(s => s.dayOfWeek === dayOfWeek),
        studentCount: c.students?.length || 0,
        maxStudents: c.maxStudents
      })),
      finance: {
        monthRevenue,
        monthExpense: monthExpenseTotal,
        monthProfit: monthRevenue - monthExpenseTotal,
        pendingFeeCount: pendingFees.length
      },
      warnings
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;
