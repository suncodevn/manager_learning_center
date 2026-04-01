const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema({
  branch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  fullName: {
    type: String,
    required: [true, 'Vui lòng nhập họ tên giáo viên']
  },
  phone: {
    type: String,
    required: [true, 'Vui lòng nhập SĐT']
  },
  subjects: {
    type: [String],
    required: [true, 'Vui lòng chọn môn dạy']
    // e.g. ['Toán', 'Lý']
  },
  paymentType: {
    type: String,
    enum: ['per_session', 'monthly', 'percentage'],
    default: 'per_session'
    // per_session = theo buổi, monthly = theo tháng, percentage = theo % học phí
  },
  paymentAmount: {
    type: Number,
    default: 0
    // Số tiền / buổi hoặc / tháng hoặc % tùy paymentType
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'inactive'],
    default: 'active'
    // active = Đang dạy, paused = Tạm nghỉ, inactive = Đã nghỉ
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Teacher', teacherSchema);
