import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import { exportSingleResultExcel, resolveStudentFullName } from '../../utils/exportHelper';
import './AdminScoreboardPage.css';

function AdminScoreboardPage() {
  const { id } = useParams();
  const routerNavigate = useNavigate();
  const [scoreRows, setScoreRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadExamScores = async () => {
      try {
        const res = await fetch(`http://localhost:5001/api/results/exam/${id}`);
        const payload = await res.json();
        setScoreRows(payload);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    loadExamScores();
  }, [id]);

  const escapeCsvCell = (value) => {
    const str = String(value ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const downloadCsvReport = () => {
    const csvColumns = ['Họ và tên', 'Email', 'Điểm', 'Tổng câu', 'Số câu đúng', 'Thời gian nộp'];
    const csvRows = scoreRows.map((row) => [
      resolveStudentFullName(row),
      row.student?.email || '',
      row.score,
      row.totalQuestions,
      row.correctCount,
      row.completedAt ? new Date(row.completedAt).toLocaleString('vi-VN') : ''
    ]);
    const csvBody =
      '\uFEFF' +
      csvColumns.map(escapeCsvCell).join(',') +
      '\n' +
      csvRows.map((item) => item.map(escapeCsvCell).join(',')).join('\n');
    const fileBlob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(fileBlob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = objectUrl;
    downloadAnchor.download = `KetQua_BaiThi_${id}.csv`;
    downloadAnchor.click();
    URL.revokeObjectURL(objectUrl);
  };

  return (
    <div className="admin-bg">
      <AdminSidebarShell />
      <div className="admin-results-container">
        <div className="admin-results-header">
          <h2>Kết quả bài thi</h2>
          <button onClick={downloadCsvReport} className="btn-export">Export CSV</button>
        </div>

        {isLoading ? (
          <div className="modern-card" style={{ padding: 28, color: 'var(--text-muted)' }}>Đang tải...</div>
        ) : (
          <div className="modern-table-card">
            <table className="results-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Họ và tên</th>
                  <th>Email</th>
                  <th>Điểm</th>
                  <th>Số câu đúng</th>
                  <th>Tổng câu</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {scoreRows.map((row, idx) => (
                  <tr key={row._id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {resolveStudentFullName(row)}
                    </td>
                    <td>{row.student?.email || '—'}</td>
                    <td><span className="score-pill">{row.score}</span></td>
                    <td>{row.correctCount}</td>
                    <td>{row.totalQuestions}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn-view-detail"
                          onClick={() => routerNavigate(`/admin/review/${row._id}`)}
                        >
                          Xem chi tiết
                        </button>
                        <button
                          type="button"
                          className="btn-row-export"
                          onClick={() => exportSingleResultExcel(row)}
                        >
                          Xuất Excel
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminScoreboardPage;
