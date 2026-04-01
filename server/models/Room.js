const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  branch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: [true, 'Phòng học phải thuộc một cơ sở']
  },
  name: {
    type: String,
    required: [true, 'Vui lòng nhập tên phòng'],
    trim: true
  },
  capacity: {
    type: Number,
    required: [true, 'Vui lòng nhập sức chứa'],
    min: 1
  },
  equipment: {
    type: [String],
    default: []
    // e.g. ['Bảng trắng', 'Máy chiếu', 'Điều hòa']
  },
  description: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Compound index: room name unique within a branch
roomSchema.index({ branch: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Room', roomSchema);
