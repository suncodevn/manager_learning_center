const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
  branch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Vui lòng nhập tên lớp'],
    trim: true
    // e.g. 'Toán 6A', 'Anh 7B'
  },
  grade: {
    type: Number,
    required: [true, 'Vui lòng chọn khối'],
    enum: [6, 7, 8, 9]
  },
  subject: {
    type: String,
    required: [true, 'Vui lòng chọn môn học']
    // e.g. 'Toán', 'Văn', 'Anh', 'Lý', 'Hóa'
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Teacher',
    required: [true, 'Vui lòng chọn giáo viên']
  },
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: [true, 'Vui lòng chọn phòng học']
  },
  schedule: [{
    dayOfWeek: {
      type: Number,
      required: true
      // 0 = CN, 1 = T2, 2 = T3, ..., 6 = T7
    },
    startTime: {
      type: String,
      required: true
      // Format: 'HH:mm' e.g. '17:00'
    },
    endTime: {
      type: String,
      required: true
      // Format: 'HH:mm' e.g. '19:00'
    }
  }],
  tuitionFee: {
    type: Number,
    required: [true, 'Vui lòng nhập học phí'],
    min: 0
    // Học phí / tháng (VNĐ)
  },
  feeType: {
    type: String,
    enum: ['monthly', 'per_session'],
    default: 'monthly'
    // monthly = cố định/tháng, per_session = theo buổi thực học
  },
  maxStudents: {
    type: Number,
    default: 30
  },
  students: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  }],
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'completed'],
    default: 'active'
  }
}, {
  timestamps: true
});

classSchema.index({ branch: 1, grade: 1 });

// Virtual: current student count
classSchema.virtual('studentCount').get(function() {
  return this.students ? this.students.length : 0;
});

classSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Class', classSchema);
