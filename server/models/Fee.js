const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema({
  branch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  class: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true
  },
  month: {
    type: Number,
    required: true
    // 1-12
  },
  year: {
    type: Number,
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  totalSessions: {
    type: Number,
    default: 0
    // Tổng buổi trong tháng
  },
  attendedSessions: {
    type: Number,
    default: 0
    // Số buổi đi học thực tế
  },
  status: {
    type: String,
    enum: ['pending', 'paid', 'overdue'],
    default: 'pending'
    // pending = Chưa đóng, paid = Đã đóng, overdue = Quá hạn
  },
  paidDate: {
    type: Date,
    default: null
  },
  paidAmount: {
    type: Number,
    default: 0
  },
  note: {
    type: String,
    default: ''
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

feeSchema.index({ branch: 1, student: 1, class: 1, month: 1, year: 1 }, { unique: true });
feeSchema.index({ status: 1 });

module.exports = mongoose.model('Fee', feeSchema);
