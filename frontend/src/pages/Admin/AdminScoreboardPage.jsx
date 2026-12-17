import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import './AdminScoreboardPage.css';

function AdminScoreboardPage() {
  const { id } = useParams();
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

  const downloadCsvReport = () => {
    const csvColumns = ['Student', 'Score', 'Total Questions', 'Correct Count', 'Submitted At'];
    const csvRows = scoreRows.map((row) => [
      row.student.name || row.student.email,
      row.score,
      row.totalQuestions,
      row.correctCount,
      row.completedAt || ''
    ]);
    const csvBody = csvColumns.join(',') + '\n' + csvRows.map((item) => item.join(',')).join('\n');
    const fileBlob = new Blob([csvBody], { type: 'text/csv' });
    const objectUrl = URL.createObjectURL(fileBlob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = objectUrl;
    downloadAnchor.download = `results_${id}.csv`;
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
                  <th>Học sinh</th>
                  <th>Điểm</th>
                  <th>Số câu đúng</th>
                  <th>Tổng câu</th>
                </tr>
              </thead>
              <tbody>
                {scoreRows.map((row, idx) => (
                  <tr key={row._id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{row.student?.name || row.student?.email}</td>
                    <td><span className="score-pill">{row.score}</span></td>
                    <td>{row.correctCount}</td>
                    <td>{row.totalQuestions}</td>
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
