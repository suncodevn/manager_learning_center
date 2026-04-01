const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  branch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true
  },
  category: {
    type: String,
    required: [true, 'Vui lòng chọn loại chi phí'],
    enum: [
      'teacher_salary',   // Lương giáo viên
      'rent',             // Thuê mặt bằng
      'utilities',        // Điện/Nước
      'equipment',        // Vật tư/Thiết bị
      'marketing',        // Marketing
      'maintenance',      // Sửa chữa/Bảo trì
      'other'             // Khác
    ]
  },
  description: {
    type: String,
    required: [true, 'Vui lòng nhập mô tả']
  },
  amount: {
    type: Number,
    required: [true, 'Vui lòng nhập số tiền'],
    min: 0
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  isRecurring: {
    type: Boolean,
    default: false
    // Chi phí định kỳ hàng tháng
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

expenseSchema.index({ branch: 1, date: -1 });
expenseSchema.index({ category: 1 });

// Category labels in Vietnamese
expenseSchema.statics.getCategoryLabels = function() {
  return {
    teacher_salary: 'Lương giáo viên',
    rent: 'Thuê mặt bằng',
    utilities: 'Điện / Nước',
    equipment: 'Vật tư / Thiết bị',
    marketing: 'Marketing',
    maintenance: 'Sửa chữa / Bảo trì',
    other: 'Khác'
  };
};

module.exports = mongoose.model('Expense', expenseSchema);
