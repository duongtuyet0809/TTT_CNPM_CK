import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import './TeacherDashboardPage.css';

function TeacherDashboardPage() {
  const routerNavigate = useNavigate();
  const [teacherName] = useState(() => {
    const cachedRaw = localStorage.getItem('currentUser');
    return cachedRaw ? (JSON.parse(cachedRaw).name || 'Giáo viên') : 'Giáo viên';
  });
  const [fallbackDateLabel] = useState(() => new Date().toLocaleDateString('vi-VN'));
  const [overviewStats, setOverviewStats] = useState({
    totalExams: 0,
    totalQuestions: 0,
    totalStudents: 0,
    totalResults: 0
  });
  const [latestExams, setLatestExams] = useState([]);

  useEffect(() => {
    fetch('http://localhost:5001/api/teacher/stats')
      .then((res) => res.json())
      .then((payload) => setOverviewStats(payload))
      .catch((err) => console.error('Lỗi fetch stats:', err));

    fetch('http://localhost:5001/api/teacher/recent-exams')
      .then((res) => res.json())
      .then((payload) => setLatestExams(payload))
      .catch((err) => console.error('Lỗi fetch exams:', err));
  }, []);

  const resolveExamState = (startTime, endTime) => {
    const currentTime = new Date();
    const openAt = new Date(startTime);
    const closeAt = new Date(endTime);

    if (currentTime >= openAt && currentTime <= closeAt) return { label: 'Đang diễn ra', class: 'active' };
    if (currentTime < openAt) return { label: 'Sắp diễn ra', class: 'upcoming' };
    return { label: 'Đã kết thúc', class: 'ended' };
  };

  return (
    <div className="teacher-bg">
      <TeacherSidebarShell />
      <div className="overview-container">
        <div className="teacher-bento-top">
          <div className="teacher-hero-bento">
            <span className="bento-eyebrow">Bảng điều khiển giáo viên</span>
            <h1>Xin chào, {teacherName}!</h1>
            <p>Quản lý lớp học, biên soạn ngân hàng câu hỏi và tổ chức kỳ thi trực tuyến.</p>
            <div className="bento-hero-actions">
              <button type="button" className="bento-btn-primary" onClick={() => routerNavigate('/teacher/organize')}>
                Tổ chức bài thi
              </button>
              <button type="button" className="bento-btn-ghost" onClick={() => routerNavigate('/teacher/classes')}>
                Quản lý lớp học
              </button>
            </div>
          </div>

          <div className="stats-grid teacher-bento-stats">
            <div className="stat-card">
              <div className="stat-card-top">
                <h3>Tổng số bài thi</h3>
                <span className="stat-dot indigo" />
              </div>
              <p className="stat-number">{overviewStats.totalExams}</p>
            </div>
            <div className="stat-card">
              <div className="stat-card-top">
                <h3>Ngân hàng câu hỏi</h3>
                <span className="stat-dot teal" />
              </div>
              <p className="stat-number">{overviewStats.totalQuestions}</p>
            </div>
            <div className="stat-card">
              <div className="stat-card-top">
                <h3>Học sinh tham gia</h3>
                <span className="stat-dot blue" />
              </div>
              <p className="stat-number">{overviewStats.totalStudents}</p>
            </div>
            <div className="stat-card">
              <div className="stat-card-top">
                <h3>Lượt thi hoàn thành</h3>
                <span className="stat-dot amber" />
              </div>
              <p className="stat-number text-orange">{overviewStats.totalResults}</p>
            </div>
          </div>
        </div>

        <div className="recent-section">
          <div className="section-header-row">
            <h2>Bài thi gần đây</h2>
            <button type="button" className="btn-link-muted" onClick={() => routerNavigate('/teacher/history')}>
              Xem tất cả →
            </button>
          </div>
          <div className="exam-table-wrapper">
            <table className="exam-table">
              <thead>
                <tr>
                  <th>Tên bài thi</th>
                  <th>Mã thi (ID)</th>
                  <th>Trạng thái</th>
                  <th>Ngày tạo</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {latestExams.length > 0 ? (
                  latestExams.map((examRow) => {
                    const examState = resolveExamState(examRow.startTime, examRow.endTime);
                    return (
                      <tr key={examRow._id}>
                        <td className="exam-name-cell">{examRow.title}</td>
                        <td><span className="code-badge">{examRow._id.slice(-6).toUpperCase()}</span></td>
                        <td><span className={`status-badge ${examState.class}`}>{examState.label}</span></td>
                        <td>{examRow.createdAt ? new Date(examRow.createdAt).toLocaleDateString('vi-VN') : fallbackDateLabel}</td>
                        <td>
                          <button
                            className="btn-action"
                            onClick={() => routerNavigate('/teacher/history', { state: { selectedExamId: examRow._id } })}
                          >
                            Chi tiết
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                      Chưa có bài thi nào được tạo.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TeacherDashboardPage;
