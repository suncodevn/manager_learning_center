'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useBranch } from '@/contexts/BranchContext';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import dynamic from 'next/dynamic';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const dayNames = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

export default function DashboardPage() {
  const { id } = useParams();
  const { currentBranch } = useBranch();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadDashboard = async () => {
    try {
      const res = await api.get(`/dashboard/${id}`);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return <p className="text-dark-400">Không thể tải dữ liệu</p>;
  }

  const statCards = [
    { label: 'Học viên', value: data.counts.students, icon: '👨‍🎓', color: 'from-primary-500 to-indigo-500' },
    { label: 'Giáo viên', value: data.counts.teachers, icon: '👨‍🏫', color: 'from-accent-500 to-teal-500' },
    { label: 'Phòng học', value: data.counts.rooms, icon: '🚪', color: 'from-purple-500 to-pink-500' },
    { label: 'Lớp học', value: data.counts.classes, icon: '📚', color: 'from-amber-500 to-orange-500' }
  ];

  const formatMoney = (amount) => {
    if (amount >= 1000000) return `${(amount / 1000000).toFixed(1)}tr`;
    if (amount >= 1000) return `${(amount / 1000).toFixed(0)}K`;
    return amount.toString();
  };

  const now = new Date();

  // Chart configs
  const chartTheme = { mode: 'dark', palette: 'palette1', background: 'transparent' };
  const revenueChartOptions = data.charts ? {
    theme: chartTheme,
    chart: { type: 'area', toolbar: { show: false }, background: 'transparent' },
    colors: ['#0ea5e9', '#f43f5e'],
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 2 },
    xaxis: { 
      categories: data.charts.revenueHistory.map(r => r.month), 
      axisBorder: { show: false }, grid: { show: false }, 
      labels: { style: { colors: '#94a3b8' } }
    },
    yaxis: {
      labels: { formatter: (val) => formatMoney(val), style: { colors: '#94a3b8' } }
    },
    grid: { borderColor: '#334155', strokeDashArray: 4 },
    legend: { labels: { colors: '#cbd5e1' } }
  } : null;

  const revenueChartSeries = data.charts ? [
    { name: 'Thu', data: data.charts.revenueHistory.map(r => r.revenue) },
    { name: 'Chi', data: data.charts.revenueHistory.map(r => r.expense) }
  ] : [];

  const enrollChartOptions = data.charts ? {
    theme: chartTheme,
    chart: { type: 'bar', toolbar: { show: false }, background: 'transparent' },
    colors: ['#8b5cf6'],
    plotOptions: { bar: { borderRadius: 4, columnWidth: '50%' } },
    dataLabels: { enabled: false },
    xaxis: { 
      categories: data.charts.enrollmentHistory.map(r => r.month),
      labels: { style: { colors: '#94a3b8' } }
    },
    yaxis: { labels: { style: { colors: '#94a3b8' } } },
    grid: { borderColor: '#334155', strokeDashArray: 4 }
  } : null;

  const enrollChartSeries = data.charts ? [
    { name: 'Học viên mới', data: data.charts.enrollmentHistory.map(r => r.count) }
  ] : [];

  // Students by Grade Donut
  const studentGradeOptions = {
    theme: chartTheme,
    chart: { type: 'donut', background: 'transparent' },
    labels: data.studentsByGrade?.map(s => s.grade) || [],
    colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#6366f1'],
    stroke: { show: false },
    dataLabels: { enabled: false },
    legend: { position: 'bottom', labels: { colors: '#cbd5e1' } },
    plotOptions: { pie: { donut: { size: '70%' } } }
  };
  const studentGradeSeries = data.studentsByGrade?.map(s => s.count) || [];

  // Expenses by Category Donut
  const expenseCategoryOptions = data.charts ? {
    theme: chartTheme,
    chart: { type: 'donut', background: 'transparent' },
    labels: data.charts.expensesByCategory.map(e => {
      const labels = { teacher_salary: 'Lương', rent: 'Mặt bằng', utilities: 'Điện/Nước', equipment: 'Thiết bị', marketing: 'Marketing', maintenance: 'Sửa chữa', other: 'Khác' };
      return labels[e.category] || e.category;
    }),
    colors: ['#f43f5e', '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#06b6d4'],
    stroke: { show: false },
    dataLabels: { enabled: false },
    legend: { position: 'bottom', labels: { colors: '#cbd5e1' } },
    plotOptions: { pie: { donut: { size: '70%' } } }
  } : null;
  const expenseCategorySeries = data.charts?.expensesByCategory.map(e => e.total) || [];

  // Fee Collection Rate Radial Bar
  const feeCollectionOptions = data.charts ? {
    theme: chartTheme,
    chart: { type: 'radialBar', background: 'transparent' },
    plotOptions: {
      radialBar: {
        hollow: { size: '65%' },
        track: { background: '#1e293b' },
        dataLabels: {
          name: { show: true, color: '#94a3b8', fontSize: '14px' },
          value: { show: true, color: '#fff', fontSize: '24px', fontWeight: 'bold', formatter: (val) => val + '%' }
        }
      }
    },
    colors: ['#10b981'],
    labels: ['Đã thu học phí'],
  } : null;
  const feeCollectionSeries = data.charts ? [data.charts.feeCollection.percentage] : [0];

  return (
    <div className="space-y-6 pb-20 overflow-x-hidden">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">{currentBranch?.name || 'Tổng quan'}</h1>
        <p className="text-dark-400 text-sm mt-1">
          {dayNames[now.getDay()]}, {now.toLocaleDateString('vi-VN')}
        </p>
      </div>

      {/* Teacher Welcome Message */}
      {user?.role === 'teacher' && (
        <div className="glass rounded-2xl p-6 border border-primary-500/30">
          <h2 className="text-xl font-semibold text-white mb-2">Xin chào giáo viên {user.username}!</h2>
          <p className="text-dark-300 text-sm">Chúc bạn một ngày làm việc hiệu quả. Dưới đây là lịch dạy của bạn trong ngày hôm nay.</p>
        </div>
      )}

      {/* Stat Cards - Only for admin, manager, staff */}
      {['admin', 'manager', 'staff'].includes(user?.role) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((card) => (
            <div key={card.label} className="glass rounded-2xl p-5 hover:bg-white/8 transition-all group">
              <div className="flex items-center justify-between mb-3">
                <span className="text-2xl">{card.icon}</span>
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${card.color} opacity-20 group-hover:opacity-40 transition-opacity`} />
              </div>
              <p className="text-3xl font-bold text-white">{card.value}</p>
              <p className="text-sm text-dark-400 mt-1">{card.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Charts Section 1 (Main Trends) */}
      {['admin', 'manager'].includes(user?.role) && data.charts && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10 w-full">
          {/* Revenue Chart */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4">📈 Biểu đồ Tài chính (6 tháng)</h2>
            <div className="w-full h-[300px]">
               <ReactApexChart 
                 options={revenueChartOptions} 
                 series={revenueChartSeries} 
                 type="area" 
                 height="100%" 
               />
            </div>
          </div>
          {/* Enrollment Chart */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4">👨‍🎓 Học viên mới (6 tháng)</h2>
            <div className="w-full h-[300px]">
               <ReactApexChart 
                 options={enrollChartOptions} 
                 series={enrollChartSeries} 
                 type="bar" 
                 height="100%" 
               />
            </div>
          </div>
        </div>
      )}

      {/* Charts Section 2 (Deep Dive) */}
      {['admin', 'manager', 'staff'].includes(user?.role) && data.charts && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10 w-full">
          {/* Fee Collection Rate */}
          <div className="glass rounded-2xl p-6 flex flex-col items-center justify-center">
            <h2 className="text-lg font-semibold text-white mb-2 w-full text-left">Tiến độ thu học phí</h2>
            <div className="w-full h-[250px] flex items-center justify-center">
               <ReactApexChart 
                 options={feeCollectionOptions} 
                 series={feeCollectionSeries} 
                 type="radialBar" 
                 height="300" 
               />
            </div>
            <div className="w-full text-center text-sm text-dark-400 mt-[-20px]">
              Đã thu: <span className="text-white font-semibold">{formatMoney(data.charts.feeCollection.collected)}</span> / {formatMoney(data.charts.feeCollection.expected)}
            </div>
          </div>

          {/* Students by Grade */}
          <div className="glass rounded-2xl p-6 flex flex-col items-center">
            <h2 className="text-lg font-semibold text-white mb-4 w-full text-left">Phân bổ học viên</h2>
            <div className="w-full h-[250px] flex items-center justify-center">
              {studentGradeSeries.length > 0 ? (
                 <ReactApexChart 
                   options={studentGradeOptions} 
                   series={studentGradeSeries} 
                   type="donut" 
                   height="300" 
                 />
              ) : (
                <p className="text-dark-400">Chưa có học viên active</p>
              )}
            </div>
          </div>

          {/* Expense Breakdown */}
          <div className="glass rounded-2xl p-6 flex flex-col items-center">
            <h2 className="text-lg font-semibold text-white mb-4 w-full text-left">Cơ cấu chi phí</h2>
            <div className="w-full h-[250px] flex items-center justify-center">
              {expenseCategorySeries.length > 0 ? (
                 <ReactApexChart 
                   options={expenseCategoryOptions} 
                   series={expenseCategorySeries} 
                   type="donut" 
                   height="300" 
                 />
              ) : (
                <p className="text-dark-400">Chưa có chi phí nào</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Finance Summary + Warnings */}
      <div className={`grid grid-cols-1 ${['admin', 'manager'].includes(user?.role) ? 'lg:grid-cols-3' : ''} gap-6 relative z-10 w-full`}>
        {/* Finance - Only for Admin/Manager */}
        {['admin', 'manager'].includes(user?.role) && (
          <div className="lg:col-span-2 glass rounded-2xl p-6 flex flex-col justify-center">
            <h2 className="text-lg font-semibold text-white mb-4">💰 Tình hình kinh doanh tháng {now.getMonth() + 1}</h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-xl bg-accent-500/10 border border-accent-500/20 p-4 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-accent-500/20 to-transparent rounded-bl-full translate-x-8 -translate-y-8 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform"/>
                <p className="text-xs text-accent-400 mb-1">Thu</p>
                <p className="text-xl font-bold text-accent-300 relative z-10">{formatMoney(data.finance.monthRevenue)}đ</p>
              </div>
              <div className="rounded-xl bg-danger-500/10 border border-danger-500/20 p-4 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-danger-500/20 to-transparent rounded-bl-full translate-x-8 -translate-y-8 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform"/>
                <p className="text-xs text-danger-400 mb-1">Chi</p>
                <p className="text-xl font-bold text-danger-400 relative z-10">{formatMoney(data.finance.monthExpense)}đ</p>
              </div>
              <div className={`rounded-xl p-4 relative overflow-hidden group ${data.finance.monthProfit >= 0 ? 'bg-primary-500/10 border border-primary-500/20' : 'bg-danger-500/10 border border-danger-500/20'}`}>
                <div className={`absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-primary-500/20 to-transparent rounded-bl-full translate-x-8 -translate-y-8 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform`}/>
                <p className="text-xs text-dark-400 mb-1">Lợi nhuận</p>
                <p className={`text-xl font-bold relative z-10 ${data.finance.monthProfit >= 0 ? 'text-primary-400' : 'text-danger-400'}`}>
                  {data.finance.monthProfit >= 0 ? '+' : ''}{formatMoney(data.finance.monthProfit)}đ
                </p>
              </div>
            </div>
            {data.finance.pendingFeeCount > 0 && (
              <p className="mt-4 text-sm text-warning-400 border border-warning-500/20 bg-warning-500/10 px-4 py-2 rounded-lg inline-block self-start">
                ⚠️ Cần thu: <strong>{data.finance.pendingFeeCount}</strong> học viên nợ học phí ({formatMoney(data.charts.feeCollection.expected - data.charts.feeCollection.collected)})
              </p>
            )}
          </div>
        )}

        {/* Warnings */}
        <div className="glass rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">⚠️ Cảnh báo</h2>
          {data.warnings.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-2xl mb-2">✅</p>
              <p className="text-sm text-dark-400">Không có cảnh báo</p>
            </div>
          ) : (
            <div className="space-y-2">
              {data.warnings.map((w, i) => (
                <div key={i} className={`px-3 py-2 rounded-lg text-sm ${
                  w.type === 'capacity' ? 'bg-warning-500/10 text-warning-400 border border-warning-500/20' :
                  w.type === 'fee' ? 'bg-danger-500/10 text-danger-400 border border-danger-500/20' :
                  'bg-primary-500/10 text-primary-300 border border-primary-500/20'
                }`}>
                  {w.message}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Today's Classes */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4">
          📋 Lớp học hôm nay ({dayNames[now.getDay()]})
        </h2>
        {data.todayClasses.length === 0 ? (
          <p className="text-dark-400 text-sm text-center py-8">Không có lớp học hôm nay</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.todayClasses.map((cls) => (
              <div key={cls.id} className="rounded-xl bg-dark-800/50 border border-white/5 p-4 hover:border-primary-500/30 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-white">{cls.name}</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-primary-500/20 text-primary-300">{cls.subject}</span>
                </div>
                <div className="space-y-1 text-sm text-dark-400">
                  <p>👨‍🏫 {cls.teacher}</p>
                  <p>🚪 {cls.room}</p>
                  {cls.schedule.map((s, i) => (
                    <p key={i}>🕐 {s.startTime} - {s.endTime}</p>
                  ))}
                  <p>👥 {cls.studentCount}/{cls.maxStudents} học viên</p>
                </div>
                {cls.studentCount >= cls.maxStudents * 0.9 && (
                  <p className="mt-2 text-xs text-warning-400">⚠️ Lớp sắp đầy</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Student by Grade - Only for admin, manager, staff */}
      {['admin', 'manager', 'staff'].includes(user?.role) && (
        <div className="glass rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">📊 Học viên theo khối</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[6, 7, 8, 9].map(grade => {
              const found = data.studentsByGrade.find(s => s.grade === grade);
              const count = found ? found.count : 0;
              const total = data.counts.students || 1;
              const percent = Math.round((count / total) * 100);
              return (
                <div key={grade} className="rounded-xl bg-dark-800/50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-dark-300">Lớp {grade}</p>
                    <p className="text-lg font-bold text-white">{count}</p>
                  </div>
                  <div className="w-full h-2 rounded-full bg-dark-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500 transition-all duration-1000"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="text-xs text-dark-500 mt-1">{percent}% tổng</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
