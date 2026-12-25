import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StudentSidebarShell from '../../components/StudentSidebarShell';
import './StudentScoreHistoryPage.css';

function StudentScoreHistoryPage() {
  const [submissionRows, setSubmissionRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const routerNavigate = useNavigate();

  useEffect(() => {
    const cachedRaw = localStorage.getItem('currentUser');
    if (cachedRaw) {
      const account = JSON.parse(cachedRaw);
      fetch(`http://localhost:5001/api/results/student/${account.id || account._id}`)
        .then(async (res) => {
          if (!res.ok) {
            const errBody = await res.text();
            throw new Error(`HTTP ${res.status}: ${errBody}`);
          }
          return res.json();
        })
        .then((payload) => {
          if (Array.isArray(payload)) {
            setSubmissionRows(payload);
          } else {
            console.warn('Unexpected results response:', payload);
            setSubmissionRows([]);
          }
          setIsLoading(false);
        })
        .catch((err) => {
          console.error('Fetch student history error:', err);
          setIsLoading(false);
        });
    }
  }, []);

  return (
    <div className="history-page">
      <StudentSidebarShell />
      <div className="history-container">
        <div className="history-header">
          <h2>Lịch sử kết quả thi</h2>
        </div>

        <div className="table-wrapper">
          <table className="history-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Tên kỳ thi</th>
                <th>Thời điểm nộp</th>
                <th>Thời gian</th>
                <th>Số câu đúng</th>
                <th>Tỉ lệ</th>
                <th>Kết quả</th>
                <th className="text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {submissionRows.map((entry, idx) => {
                const accuracyPercent = Math.round((entry.correctCount / entry.totalQuestions) * 100);
                const passedThreshold = accuracyPercent >= 50;

                return (
                  <tr key={entry._id} className="history-row">
                    <td>{idx + 1}</td>
                    <td className="exam-title">{entry.exam?.title || 'N/A'}</td>
                    <td>{new Date(entry.completedAt).toLocaleString('vi-VN')}</td>
                    <td>{entry.exam?.durationMinutes ? `${entry.exam.durationMinutes} phút` : `${entry.totalQuestions * 2} phút`}</td>
                    <td className="score-cell">
                      {entry.correctCount}/{entry.totalQuestions}
                    </td>
                    <td>{accuracyPercent}%</td>
                    <td>
                      <span className={`result-badge ${passedThreshold ? 'pass' : 'fail'}`}>
                        {passedThreshold ? 'Đạt' : 'Không đạt'}
                      </span>
                    </td>
                    <td className="text-center">
                      <button className="btn-detail-view" onClick={() => routerNavigate(`/student/review/${entry._id}`)}>
                        Xem chi tiết
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {submissionRows.length === 0 && !isLoading && (
            <div className="no-data">Bạn chưa hoàn thành bài thi nào.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentScoreHistoryPage;
