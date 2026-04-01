const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  branch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true
  },
  fullName: {
    type: String,
    required: [true, 'Vui lòng nhập họ tên học viên']
  },
  grade: {
    type: Number,
    required: [true, 'Vui lòng chọn khối lớp'],
    enum: [6, 7, 8, 9]
  },
  school: {
    type: String,
    default: ''
    // Trường THCS đang học
  },
  parentPhone: {
    type: String,
    required: [true, 'Vui lòng nhập SĐT phụ huynh']
  },
  parentPhone2: {
    type: String,
    default: ''
  },
  parentName: {
    type: String,
    default: ''
  },
  enrollDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'inactive'],
    default: 'active'
    // active = Đang học, paused = Tạm nghỉ, inactive = Đã nghỉ
  },
  note: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Index for searching
studentSchema.index({ fullName: 'text' });
studentSchema.index({ branch: 1, grade: 1 });
studentSchema.index({ parentPhone: 1 });

module.exports = mongoose.model('Student', studentSchema);
