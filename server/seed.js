require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Branch = require('./models/Branch');
const Room = require('./models/Room');
const Teacher = require('./models/Teacher');
const Student = require('./models/Student');
const Class = require('./models/Class');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Branch.deleteMany({}),
      Room.deleteMany({}),
      Teacher.deleteMany({}),
      Student.deleteMany({}),
      Class.deleteMany({})
    ]);
    console.log('🗑️ Cleared existing data');

    // Create branches
    const branches = await Branch.create([
      { name: 'Cơ Sở 1', address: '123 Nguyễn Văn A, Quận 1, TP.HCM', phone: '028-1234-5678' },
      { name: 'Cơ Sở 2', address: '456 Trần Hưng Đạo, Quận 5, TP.HCM', phone: '028-8765-4321' }
    ]);
    console.log(`✅ Created ${branches.length} branches`);

    // Create admin user
    const admin = await User.create({
      username: 'admin',
      password: 'admin123',
      fullName: 'Quản Trị Viên',
      phone: '0901234567',
      role: 'admin',
      assignedBranches: branches.map(b => b._id)
    });
    console.log(`✅ Created admin user: admin / admin123`);

    // Create manager
    const manager = await User.create({
      username: 'quanly1',
      password: 'quanly123',
      fullName: 'Nguyễn Văn Quản Lý',
      phone: '0912345678',
      role: 'manager',
      assignedBranches: [branches[0]._id]
    });
    console.log(`✅ Created manager: quanly1 / quanly123`);

    // Create rooms for branch 1
    const rooms1 = await Room.create([
      { branch: branches[0]._id, name: 'Phòng 101', capacity: 30, equipment: ['Bảng trắng', 'Máy chiếu', 'Điều hòa'] },
      { branch: branches[0]._id, name: 'Phòng 102', capacity: 25, equipment: ['Bảng trắng', 'Điều hòa'] },
      { branch: branches[0]._id, name: 'Phòng 103', capacity: 35, equipment: ['Bảng trắng', 'Máy chiếu', 'Điều hòa'] },
      { branch: branches[0]._id, name: 'Phòng 104', capacity: 20, equipment: ['Bảng trắng'] },
      { branch: branches[0]._id, name: 'Phòng 105', capacity: 30, equipment: ['Bảng trắng', 'Điều hòa'] },
      { branch: branches[0]._id, name: 'Phòng 106', capacity: 25, equipment: ['Bảng trắng', 'Máy chiếu'] }
    ]);
    console.log(`✅ Created ${rooms1.length} rooms for Cơ Sở 1`);

    // Create rooms for branch 2
    const rooms2 = await Room.create([
      { branch: branches[1]._id, name: 'Phòng A1', capacity: 30, equipment: ['Bảng trắng', 'Máy chiếu', 'Điều hòa'] },
      { branch: branches[1]._id, name: 'Phòng A2', capacity: 25, equipment: ['Bảng trắng', 'Điều hòa'] },
      { branch: branches[1]._id, name: 'Phòng A3', capacity: 30, equipment: ['Bảng trắng', 'Máy chiếu'] },
      { branch: branches[1]._id, name: 'Phòng A4', capacity: 20, equipment: ['Bảng trắng'] }
    ]);
    console.log(`✅ Created ${rooms2.length} rooms for Cơ Sở 2`);

    // Create teachers for branch 1
    const teachers1 = await Teacher.create([
      { branch: branches[0]._id, fullName: 'Nguyễn Thị Hoa', phone: '0901111001', subjects: ['Toán'], paymentType: 'per_session', paymentAmount: 200000 },
      { branch: branches[0]._id, fullName: 'Trần Văn Nam', phone: '0901111002', subjects: ['Toán'], paymentType: 'per_session', paymentAmount: 250000 },
      { branch: branches[0]._id, fullName: 'Lê Thị Lan', phone: '0901111003', subjects: ['Anh Văn'], paymentType: 'per_session', paymentAmount: 220000 },
      { branch: branches[0]._id, fullName: 'Phạm Văn Đức', phone: '0901111004', subjects: ['Lý'], paymentType: 'per_session', paymentAmount: 200000 },
      { branch: branches[0]._id, fullName: 'Hoàng Thị Mai', phone: '0901111005', subjects: ['Văn'], paymentType: 'per_session', paymentAmount: 180000 },
      { branch: branches[0]._id, fullName: 'Vũ Minh Tuấn', phone: '0901111006', subjects: ['Hóa'], paymentType: 'per_session', paymentAmount: 200000 }
    ]);
    console.log(`✅ Created ${teachers1.length} teachers for Cơ Sở 1`);

    // Create teachers for branch 2
    const teachers2 = await Teacher.create([
      { branch: branches[1]._id, fullName: 'Đỗ Thị Thanh', phone: '0902222001', subjects: ['Toán'], paymentType: 'per_session', paymentAmount: 200000 },
      { branch: branches[1]._id, fullName: 'Bùi Quốc Hùng', phone: '0902222002', subjects: ['Anh Văn'], paymentType: 'per_session', paymentAmount: 230000 },
      { branch: branches[1]._id, fullName: 'Ngô Thị Bích', phone: '0902222003', subjects: ['Văn', 'Lý'], paymentType: 'per_session', paymentAmount: 190000 }
    ]);
    console.log(`✅ Created ${teachers2.length} teachers for Cơ Sở 2`);

    // Create students for branch 1
    const studentNames = [
      'Nguyễn Minh Anh', 'Trần Gia Bảo', 'Lê Thanh Cường', 'Phạm Thị Dung', 'Hoàng Đức Em',
      'Vũ Thị Phương', 'Đặng Quốc Gia', 'Bùi Thị Hà', 'Ngô Văn Inh', 'Đỗ Thị Kim',
      'Trịnh Văn Long', 'Mai Thị Mỹ', 'Lý Hoàng Nam', 'Tạ Thị Oanh', 'Phan Văn Phúc',
      'Châu Thị Quỳnh', 'Đinh Văn Rạng', 'Hồ Thị Sen', 'Dương Minh Tú', 'Võ Thị Uyên',
      'Lương Văn Vinh', 'Cao Thị Xuân', 'Tô Hoài Yến', 'Huỳnh Văn An', 'Kiều Thị Bình',
      'Lại Văn Công', 'Mạc Thị Diệp', 'Ninh Văn Đạt', 'Ôn Thị Giang', 'Quách Văn Hải'
    ];

    const schools = ['THCS Nguyễn Du', 'THCS Lê Quý Đôn', 'THCS Trần Hưng Đạo', 'THCS Nguyễn Trãi'];

    const students1 = [];
    for (let i = 0; i < 30; i++) {
      students1.push(await Student.create({
        branch: branches[0]._id,
        fullName: studentNames[i],
        grade: [6, 7, 8, 9][Math.floor(i / 8)] || 9,
        school: schools[i % schools.length],
        parentPhone: `090${String(3000 + i).padStart(7, '0')}`,
        parentName: `PH ${studentNames[i].split(' ').pop()}`
      }));
    }
    console.log(`✅ Created ${students1.length} students for Cơ Sở 1`);

    // Create classes for branch 1
    const classes1 = await Class.create([
      {
        branch: branches[0]._id, name: 'Toán 6A', grade: 6, subject: 'Toán',
        teacher: teachers1[0]._id, room: rooms1[0]._id,
        tuitionFee: 800000, maxStudents: 30,
        students: students1.filter(s => s.grade === 6).slice(0, 8).map(s => s._id),
        schedule: [
          { dayOfWeek: 1, startTime: '17:00', endTime: '19:00' },
          { dayOfWeek: 4, startTime: '17:00', endTime: '19:00' }
        ]
      },
      {
        branch: branches[0]._id, name: 'Toán 7A', grade: 7, subject: 'Toán',
        teacher: teachers1[1]._id, room: rooms1[1]._id,
        tuitionFee: 850000, maxStudents: 25,
        students: students1.filter(s => s.grade === 7).slice(0, 8).map(s => s._id),
        schedule: [
          { dayOfWeek: 2, startTime: '17:00', endTime: '19:00' },
          { dayOfWeek: 5, startTime: '17:00', endTime: '19:00' }
        ]
      },
      {
        branch: branches[0]._id, name: 'Anh 6A', grade: 6, subject: 'Anh Văn',
        teacher: teachers1[2]._id, room: rooms1[2]._id,
        tuitionFee: 900000, maxStudents: 35,
        students: students1.filter(s => s.grade === 6).slice(0, 6).map(s => s._id),
        schedule: [
          { dayOfWeek: 3, startTime: '17:00', endTime: '19:00' },
          { dayOfWeek: 6, startTime: '09:00', endTime: '11:00' }
        ]
      },
      {
        branch: branches[0]._id, name: 'Toán 8A', grade: 8, subject: 'Toán',
        teacher: teachers1[0]._id, room: rooms1[0]._id,
        tuitionFee: 900000, maxStudents: 30,
        students: students1.filter(s => s.grade === 8).slice(0, 8).map(s => s._id),
        schedule: [
          { dayOfWeek: 2, startTime: '19:00', endTime: '21:00' },
          { dayOfWeek: 5, startTime: '19:00', endTime: '21:00' }
        ]
      },
      {
        branch: branches[0]._id, name: 'Lý 9A', grade: 9, subject: 'Lý',
        teacher: teachers1[3]._id, room: rooms1[3]._id,
        tuitionFee: 850000, maxStudents: 20,
        students: students1.filter(s => s.grade === 9).slice(0, 6).map(s => s._id),
        schedule: [
          { dayOfWeek: 1, startTime: '19:00', endTime: '21:00' },
          { dayOfWeek: 3, startTime: '19:00', endTime: '21:00' }
        ]
      },
      {
        branch: branches[0]._id, name: 'Văn 8A', grade: 8, subject: 'Văn',
        teacher: teachers1[4]._id, room: rooms1[4]._id,
        tuitionFee: 750000, maxStudents: 30,
        students: students1.filter(s => s.grade === 8).slice(0, 7).map(s => s._id),
        schedule: [
          { dayOfWeek: 3, startTime: '15:00', endTime: '17:00' },
          { dayOfWeek: 6, startTime: '15:00', endTime: '17:00' }
        ]
      }
    ]);
    console.log(`✅ Created ${classes1.length} classes for Cơ Sở 1`);

    // Create staff user
    await User.create({
      username: 'letan1',
      password: 'letan123',
      fullName: 'Trần Thị Lễ Tân',
      phone: '0923456789',
      role: 'staff',
      assignedBranches: [branches[0]._id]
    });
    console.log(`✅ Created staff user: letan1 / letan123`);

    console.log('\n========================================');
    console.log('🎉 Seed completed successfully!');
    console.log('========================================');
    console.log('\n📝 Tài khoản đăng nhập:');
    console.log('   Admin:    admin / admin123');
    console.log('   Quản lý:  quanly1 / quanly123');
    console.log('   Lễ tân:   letan1 / letan123');
    console.log('========================================\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seed();
