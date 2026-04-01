'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useBranch } from '@/contexts/BranchContext';
import api from '@/lib/api';
import { useRequirePermission } from '@/lib/permissions';

const categoryLabels = {
  teacher_salary: 'Lương giáo viên', rent: 'Thuê mặt bằng', utilities: 'Điện / Nước',
  equipment: 'Vật tư / Thiết bị', marketing: 'Marketing', maintenance: 'Sửa chữa', other: 'Khác'
};

export default function FinancePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { currentBranch } = useBranch();
  const { hasAccess, canManageFinance, canCollectFees } = useRequirePermission('finance');
  const [tab, setTab] = useState('overview');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [report, setReport] = useState(null);
  const [fees, setFees] = useState(null);
  const [expenses, setExpenses] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    category: 'other', description: '', amount: 0, date: new Date().toISOString().split('T')[0], isRecurring: false, note: ''
  });

  useEffect(() => { 
    loadData(); 
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, month, year]);

  useEffect(() => {
    if (user?.role === 'staff' && tab === 'overview') setTab('fees');
  }, [user, tab]);

  const loadData = async () => {
    try {
      const [reportData, feesData, expensesData] = await Promise.all([
        api.get(`/finance/report?branch=${id}&month=${month}&year=${year}`),
        api.get(`/finance/fees?branch=${id}&month=${month}&year=${year}`),
        api.get(`/finance/expenses?branch=${id}&month=${month}&year=${year}`)
      ]);
      setReport(reportData);
      setFees(feesData);
      setExpenses(expensesData);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handlePayFee = async (feeId, amount) => {
    const customAmountStr = prompt(`Xác nhận thu tiền học phí.\nVui lòng nhập số tiền thực thu:`, amount);
    if (customAmountStr === null) return; // Cancelled
    
    const finalAmount = Number(customAmountStr.replace(/\D/g, '')) || amount;
    
    try {
      await api.put(`/finance/fees/${feeId}/pay`, { paidAmount: finalAmount });
      loadData();
    } catch (err) { alert(err.message); }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      await api.post('/finance/expenses', { ...expenseForm, branch: id });
      setShowExpenseModal(false);
      setExpenseForm({ category: 'other', description: '', amount: 0, date: new Date().toISOString().split('T')[0], isRecurring: false, note: '' });
      loadData();
    } catch (err) { alert(err.message); }
  };

  const handleGenerateFees = async () => {
    if (!confirm(`Phát sinh học phí tháng ${month}/${year} cho tất cả học viên đang học?`)) return;
    try {
      const res = await api.post('/finance/fees/generate', { branch: id, month, year });
      alert(`Đã tạo thành công ${res.createdCount} phiếu thu mới.`);
      loadData();
    } catch (error) {
      console.error(error);
      alert('Lỗi phát sinh học phí. Vui lòng thử lại.');
    }
  };

  const handlePrintReceipt = (fee) => {
    const printWindow = window.open('', '_blank');
    const d = new Date(fee.paidDate || new Date());
    const dateStr = `Ngày ${d.getDate().toString().padStart(2, '0')} tháng ${(d.getMonth() + 1).toString().padStart(2, '0')} năm ${d.getFullYear()}`;
    const receiptNo = `PT${d.getFullYear()}${(d.getMonth() + 1).toString().padStart(2, '0')}-${fee._id.toString().slice(-4).toUpperCase()}`;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Phiếu thu - ${fee.student?.fullName}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
            body { 
              font-family: 'Inter', Arial, sans-serif; 
              color: #1e293b;
              margin: 0;
              padding: 40px;
              font-size: 15px;
              line-height: 1.6;
              background-color: #f8fafc;
            }
            .container {
              max-width: 800px;
              margin: 0 auto;
              background: #fff;
              border: 1px solid #e2e8f0;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
              padding: 50px;
              border-radius: 12px;
            }
            .header {
              display: flex;
              justify-content: space-between;
              margin-bottom: 30px;
              border-bottom: 2px solid #3b82f6;
              padding-bottom: 25px;
            }
            .company-info h1 {
              font-size: 22px;
              margin: 0 0 5px 0;
              color: #1d4ed8;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .company-info p { margin: 2px 0; color: #475569; font-size: 14px; }
            .receipt-info { text-align: right; }
            .receipt-info .badge {
              display: inline-block;
              background: #eff6ff;
              color: #2563eb;
              padding: 4px 12px;
              border-radius: 6px;
              font-weight: 600;
              font-size: 14px;
              margin-bottom: 10px;
            }
            .title {
              text-align: center;
              font-size: 26px;
              font-weight: 700;
              margin: 20px 0 5px 0;
              color: #0f172a;
            }
            .date-subtitle {
              text-align: center;
              font-style: italic;
              color: #64748b;
              margin-bottom: 40px;
              font-size: 14px;
            }
            .content-row {
              display: flex;
              margin-bottom: 16px;
              align-items: baseline;
            }
            .label {
              width: 170px;
              font-weight: 500;
              color: #475569;
            }
            .value {
              flex: 1;
              border-bottom: 1px dashed #cbd5e1;
              padding-bottom: 2px;
              font-weight: 600;
              color: #0f172a;
            }
            .amount-box {
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              padding: 20px;
              border-radius: 8px;
              margin: 30px 0;
              display: flex;
              justify-content: space-between;
              align-items: center;
            }
            .amount-label { font-size: 16px; font-weight: 500; color: #475569; }
            .amount-value { font-size: 26px; font-weight: 700; color: #2563eb; }
            .signatures {
              display: flex;
              justify-content: space-between;
              margin-top: 60px;
              text-align: center;
            }
            .sig-block { width: 45%; }
            .sig-title { font-weight: 600; color: #0f172a; font-size: 16px; }
            .sig-sub { font-style: italic; font-size: 13px; color: #64748b; margin-top: 2px; }
            .sig-space { height: 120px; }
            .sig-name { font-weight: 600; color: #0f172a; }
            
            @media print {
              body { background: transparent; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .container { border: none; box-shadow: none; padding: 0; max-width: 100%; margin: 0; }
              .amount-box { background: #eff6ff !important; border-color: #bfdbfe !important; }
              @page { margin: 15mm; size: A5 landscape;}
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="company-info">
                <h1>TRUNG TÂM EDUCENTER</h1>
                <p><strong>Cơ sở:</strong> ${currentBranch?.name || 'Chi nhánh chính'}</p>
                <p><strong>Hotline:</strong> ${currentBranch?.phone || '0909.123.456'}</p>
              </div>
              <div class="receipt-info">
                <div class="badge">Mẫu số: 01/PT</div>
                <p style="margin: 0; color: #475569; font-size: 14px;">Số: <strong>${receiptNo}</strong></p>
              </div>
            </div>
            
            <div class="title">PHIẾU THU TIỀN HỌC PHÍ</div>
            <div class="date-subtitle">${dateStr}</div>
            
            <div class="content-row">
              <div class="label">Họ tên người nộp (HV):</div>
              <div class="value" style="text-transform: uppercase; font-size: 16px;">${fee.student?.fullName || '........................................................'}</div>
            </div>
            <div class="content-row">
              <div class="label">Học tại lớp:</div>
              <div class="value">${fee.class?.name || '........................................................'}</div>
            </div>
            <div class="content-row">
              <div class="label">SĐT liên hệ (PH):</div>
              <div class="value">${fee.student?.parentPhone || '........................................................'}</div>
            </div>
            <div class="content-row">
              <div class="label">Lý do nộp tiền:</div>
              <div class="value">Học phí tháng ${fee.month}/${fee.year}${fee.note ? ` (${fee.note})` : ''}</div>
            </div>
            
            <div class="amount-box">
              <div class="amount-label">Số tiền thực thu:</div>
              <div class="amount-value">${(fee.paidAmount || fee.amount).toLocaleString('vi-VN')} VNĐ</div>
            </div>
            
            <div class="content-row">
              <div class="label">Số tiền bằng chữ:</div>
              <div class="value" style="font-weight: 400; font-style: italic; color: #475569;">................................................................................................................................</div>
            </div>
            
            <div class="signatures">
              <div class="sig-block">
                <div class="sig-title">Người nộp tiền</div>
                <div class="sig-sub">(Ký, ghi rõ họ tên)</div>
                <div class="sig-space"></div>
                <div class="sig-name">${fee.student?.fullName || '..........................'}</div>
              </div>
              <div class="sig-block">
                <div class="sig-title">Người lập phiếu / Thủ quỹ</div>
                <div class="sig-sub">(Ký, ghi rõ họ tên)</div>
                <div class="sig-space"></div>
                <div class="sig-name">${user?.fullName || '..........................'}</div>
              </div>
            </div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
                window.onafterprint = function() { window.close(); };
              }, 600);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const formatMoney = (n) => (n || 0).toLocaleString('vi-VN') + 'đ';

  if (!hasAccess) return null;

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;
  }

  const tabs = [
    { key: 'overview', label: 'Tổng quan', roles: ['admin', 'manager'] },
    { key: 'fees', label: 'Thu học phí', roles: ['admin', 'manager', 'staff'] },
    { key: 'expenses', label: 'Chi phí', roles: ['admin', 'manager'] }
  ].filter(t => t.roles.includes(user?.role));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Tài chính</h1>
          <p className="text-dark-400 text-sm mt-1">Quản lý thu chi trung tâm</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canCollectFees && tab === 'fees' && (
            <button 
              onClick={handleGenerateFees}
              className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors"
            >
              + Phát sinh học phí
            </button>
          )}
          <select value={month} onChange={e => setMonth(Number(e.target.value))}
            className="px-3 py-2 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500">
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>Tháng {i + 1}</option>
            ))}
          </select>
          <select value={year} onChange={e => setYear(Number(e.target.value))}
            className="px-3 py-2 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500">
            {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-dark-800/50 rounded-xl p-1">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.key ? 'bg-primary-500/20 text-primary-300' : 'text-dark-400 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && report && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass rounded-2xl p-5">
              <p className="text-sm text-dark-400 mb-1">Tổng thu</p>
              <p className="text-2xl font-bold text-accent-400">{formatMoney(report.revenue)}</p>
              <p className="text-xs text-dark-500 mt-1">{report.feeCount} phiếu thu</p>
            </div>
            <div className="glass rounded-2xl p-5">
              <p className="text-sm text-dark-400 mb-1">Tổng chi</p>
              <p className="text-2xl font-bold text-danger-400">{formatMoney(report.expense)}</p>
              <p className="text-xs text-dark-500 mt-1">{report.expenseCount} khoản chi</p>
            </div>
            <div className={`glass rounded-2xl p-5 ${report.profit >= 0 ? 'glow-accent' : ''}`}>
              <p className="text-sm text-dark-400 mb-1">Lợi nhuận</p>
              <p className={`text-2xl font-bold ${report.profit >= 0 ? 'text-accent-400' : 'text-danger-400'}`}>
                {report.profit >= 0 ? '+' : ''}{formatMoney(report.profit)}
              </p>
            </div>
          </div>

          {/* Expense by category */}
          {Object.keys(report.expenseByCategory).length > 0 && (
            <div className="glass rounded-2xl p-5">
              <h3 className="text-sm font-medium text-white mb-4">Chi phí theo danh mục</h3>
              <div className="space-y-3">
                {Object.entries(report.expenseByCategory).map(([cat, amount]) => {
                  const total = report.expense || 1;
                  const pct = Math.round((amount / total) * 100);
                  return (
                    <div key={cat}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-dark-300">{cat}</span>
                        <span className="text-white font-medium">{formatMoney(amount)} ({pct}%)</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-dark-700 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-danger-500 to-warning-500 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Fees Tab */}
      {tab === 'fees' && fees && (
        <div className="space-y-4">
          <div className="flex items-center gap-4 text-sm">
            <span className="text-dark-400">Tổng: <span className="text-white font-medium">{formatMoney(fees.summary.totalAmount)}</span></span>
            <span className="text-dark-400">Đã thu: <span className="text-accent-400 font-medium">{formatMoney(fees.summary.paidAmount)}</span></span>
            <span className="text-dark-400">Chưa thu: <span className="text-danger-400 font-medium">{formatMoney(fees.summary.pendingAmount)}</span></span>
          </div>

          <div className="glass rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Học viên</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Lớp</th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-dark-400 uppercase">Số tiền</th>
                  <th className="text-center px-4 py-3 text-xs font-medium text-dark-400 uppercase">Trạng thái</th>
                  <th className="w-24" />
                </tr>
              </thead>
              <tbody>
                {fees.fees.map(fee => (
                  <tr key={fee._id} className="border-b border-white/5 last:border-0 hover:bg-white/3">
                    <td className="px-4 py-3">
                      <p className="text-sm text-white">{fee.student?.fullName}</p>
                      <p className="text-xs text-dark-500">{fee.student?.parentPhone}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-dark-300">{fee.class?.name}</td>
                    <td className="px-4 py-3 text-sm text-white text-right font-medium">{formatMoney(fee.amount)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs border ${
                        fee.status === 'paid' ? 'bg-accent-500/15 text-accent-400 border-accent-500/30' :
                        fee.status === 'overdue' ? 'bg-danger-500/15 text-danger-400 border-danger-500/30' :
                        'bg-warning-500/15 text-warning-400 border-warning-500/30'
                      }`}>
                        {fee.status === 'paid' ? 'Đã đóng' : fee.status === 'overdue' ? 'Quá hạn' : 'Chưa đóng'}
                      </span>
                    </td>
                    <td className="px-4 py-3 flex gap-2">
                      {fee.status !== 'paid' && canCollectFees && (
                        <button onClick={() => handlePayFee(fee._id, fee.amount)}
                          className="px-3 py-1.5 rounded-lg bg-accent-600 hover:bg-accent-500 text-white text-xs font-medium shadow-lg shadow-accent-500/20 transition-all flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                          </svg>
                          Thu tiền
                        </button>
                      )}
                      {fee.status === 'paid' && (
                        <button onClick={() => handlePrintReceipt(fee)}
                          className="px-3 py-1.5 rounded-lg bg-dark-700 hover:bg-dark-600 border border-dark-600 text-white text-xs font-medium transition-all flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                          </svg>
                          In phiếu
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {fees.fees.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-12 text-center text-dark-400 text-sm">Chưa có phiếu thu nào</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Expenses Tab */}
      {tab === 'expenses' && expenses && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-dark-400">Tổng chi: <span className="text-white font-medium">{formatMoney(expenses.summary.totalAmount)}</span></span>
            {canManageFinance && (
              <button onClick={() => setShowExpenseModal(true)}
                className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                Thêm khoản chi
              </button>
            )}
          </div>

          <div className="glass rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Ngày</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Loại</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Mô tả</th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-dark-400 uppercase">Số tiền</th>
                  <th className="w-16" />
                </tr>
              </thead>
              <tbody>
                {expenses.expenses.map(exp => (
                  <tr key={exp._id} className="border-b border-white/5 last:border-0 hover:bg-white/3">
                    <td className="px-4 py-3 text-sm text-dark-300">{new Date(exp.date).toLocaleDateString('vi-VN')}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md bg-dark-700 text-xs text-dark-300">{categoryLabels[exp.category] || exp.category}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-white">{exp.description}
                      {exp.isRecurring && <span className="ml-1 text-xs text-primary-400">🔄</span>}
                    </td>
                    <td className="px-4 py-3 text-sm text-danger-400 text-right font-medium">-{formatMoney(exp.amount)}</td>
                    <td className="px-4 py-3">
                      {canManageFinance && (
                        <button onClick={async () => { if (confirm('Xóa khoản chi này?')) { await api.delete(`/finance/expenses/${exp._id}`); loadData(); }}}
                          className="p-1 text-dark-500 hover:text-danger-400 transition-colors">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {expenses.expenses.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-12 text-center text-dark-400 text-sm">Chưa có khoản chi nào</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowExpenseModal(false)}>
          <div className="glass-strong rounded-2xl p-6 w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-semibold text-white mb-4">Thêm khoản chi</h2>
            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-sm text-dark-300 mb-1">Loại chi phí *</label>
                <select value={expenseForm.category} onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500">
                  {Object.entries(categoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-dark-300 mb-1">Mô tả *</label>
                <input type="text" value={expenseForm.description} onChange={e => setExpenseForm({ ...expenseForm, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Số tiền *</label>
                  <input type="number" value={expenseForm.amount} onChange={e => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" min={0} required />
                </div>
                <div>
                  <label className="block text-sm text-dark-300 mb-1">Ngày *</label>
                  <input type="date" value={expenseForm.date} onChange={e => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm focus:outline-none focus:border-primary-500" required />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={expenseForm.isRecurring} onChange={e => setExpenseForm({ ...expenseForm, isRecurring: e.target.checked })}
                  className="w-4 h-4 rounded bg-dark-800 border-dark-600 text-primary-500 focus:ring-primary-500" />
                <span className="text-sm text-dark-300">Chi phí định kỳ hàng tháng 🔄</span>
              </label>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowExpenseModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-dark-300 text-sm hover:bg-dark-700 transition-colors">Hủy</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors">Thêm</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
