import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StudentSidebarShell from '../../components/StudentSidebarShell';
import './StudentDashboardPage.css';

function StudentDashboardPage() {
  const [studentName] = useState(() => {
    const cachedRaw = localStorage.getItem('currentUser');
    if (!cachedRaw) return 'Học sinh';
    const parsed = JSON.parse(cachedRaw);
    return parsed.hoTen || parsed.name || 'Học sinh';
  });
  const [summaryMetrics, setSummaryMetrics] = useState({ count: 0, avg: 0 });
  const [enrolledClasses, setEnrolledClasses] = useState([]);

  useEffect(() => {
    const cachedRaw = localStorage.getItem('currentUser');
    const authToken = localStorage.getItem('token');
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
        .then((submissionList) => {
          if (Array.isArray(submissionList)) {
            const scoreSum = submissionList.reduce((acc, item) => acc + item.score, 0);
            setSummaryMetrics({
              count: submissionList.length,
              avg: submissionList.length > 0 ? (scoreSum / submissionList.length).toFixed(1) : 0
            });
          }
        })
        .catch((err) => console.error('Lỗi fetch stats:', err));

      if (authToken) {
        fetch('http://localhost:5001/api/classes/student', {
          headers: { Authorization: `Bearer ${authToken}` }
        })
          .then((res) => (res.ok ? res.json() : []))
          .then((list) => setEnrolledClasses(Array.isArray(list) ? list : []))
          .catch(() => setEnrolledClasses([]));
      }
    }
  }, []);

  return (
    <div className="student-bg">
      <StudentSidebarShell />
      <div className="overview-container">
        <div className="student-bento-grid">
          <div className="bento-hero-card">
            <span className="bento-eyebrow">Không gian học tập</span>
            <h1>Chào mừng, {studentName}!</h1>
            <p>
              Theo dõi kết quả rèn luyện, tham gia lớp học mới và hoàn thành các bài thi trực tuyến đúng hạn.
            </p>
            <div className="bento-hero-actions">
              <Link to="/student/join" className="bento-btn-primary">
                Vào phòng thi ngay
              </Link>
              <Link to="/student/join-class" className="bento-btn-ghost">
                Nhập mã lớp học
              </Link>
            </div>
          </div>

          <div className="stat-box bento-stat-tile">
            <div className="stat-icon indigo" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <span className="stat-label">Bài thi đã làm</span>
            <span className="stat-number">{summaryMetrics.count}</span>
            <span className="stat-subtext">Tổng số lượt đã nộp bài</span>
          </div>

          <div className="stat-box bento-stat-tile">
            <div className="stat-icon emerald" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <span className="stat-label">Điểm trung bình</span>
            <span className="stat-number emerald">{summaryMetrics.avg}</span>
            <span className="stat-subtext">Thang điểm 10 toàn khóa</span>
          </div>

          <Link to="/student/join-class" className="bento-action-card">
            <div className="bento-action-top">
              <span className="bento-step">01</span>
              <span className="bento-arrow">→</span>
            </div>
            <h3>Lớp học của tôi ({enrolledClasses.length})</h3>
            <p>Nhập mã lớp mới, xem các lớp đã tham gia hoặc rời khỏi lớp học.</p>
          </Link>

          <Link to="/student/join" className="bento-action-card">
            <div className="bento-action-top">
              <span className="bento-step">02</span>
              <span className="bento-arrow">→</span>
            </div>
            <h3>Danh sách kỳ thi</h3>
            <p>Xem lịch thi đang diễn ra, sắp tới và bắt đầu làm bài.</p>
          </Link>

          <Link to="/student/history" className="bento-action-card">
            <div className="bento-action-top">
              <span className="bento-step">03</span>
              <span className="bento-arrow">→</span>
            </div>
            <h3>Lịch sử &amp; Xem lại</h3>
            <p>Kiểm tra điểm số, tỉ lệ đúng và đối chiếu từng đáp án.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default StudentDashboardPage;
