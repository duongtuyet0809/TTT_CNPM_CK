import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StudentSidebarShell from '../../components/StudentSidebarShell';
import './StudentAssessmentListPage.css';

function StudentAssessmentListPage() {
  const routerNavigate = useNavigate();
  const [assessmentItems, setAssessmentItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [subjectFilter, setSubjectFilter] = useState('All');

  useEffect(() => {
    const cachedRaw = localStorage.getItem('currentUser');
    const account = cachedRaw ? JSON.parse(cachedRaw) : null;
    const authToken = localStorage.getItem('token');

    if (account && authToken) {
      fetch(`http://localhost:5001/api/exams/student/${account.id || account._id}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      })
        .then((res) => {
          if (!res.ok) throw new Error('Lỗi xác thực hoặc server');
          return res.json();
        })
        .then((payload) => {
          setAssessmentItems(payload);
          setIsLoading(false);
        })
        .catch((err) => {
          console.error('Fetch error:', err);
          setIsLoading(false);
        });
    }
  }, []);

  const buildOrderedAssessments = () => {
    const currentTime = new Date();
    let scopedList = assessmentItems;
    if (subjectFilter !== 'All') {
      scopedList = assessmentItems.filter(
        (item) => (item.subject || '').toLowerCase() === subjectFilter.toLowerCase()
      );
    }

    const activeBucket = [];
    const upcomingBucket = [];
    const closedBucket = [];

    scopedList.forEach((item) => {
      if (item.isCompleted) {
        closedBucket.push({ ...item, status: 'completed' });
        return;
      }

      const openAt = new Date(item.startTime);
      const closeAt = new Date(item.endTime);

      if (openAt > closeAt) {
        if (currentTime > closeAt) {
          closedBucket.push({ ...item, status: 'finished' });
        } else if (currentTime < openAt) {
          upcomingBucket.push({ ...item, status: 'upcoming' });
        } else {
          closedBucket.push({ ...item, status: 'finished' });
        }
        return;
      }

      if (currentTime >= openAt && currentTime < closeAt) activeBucket.push({ ...item, status: 'ongoing' });
      else if (currentTime < openAt) upcomingBucket.push({ ...item, status: 'upcoming' });
      else closedBucket.push({ ...item, status: 'finished' });
    });

    return [...activeBucket, ...upcomingBucket, ...closedBucket];
  };

  const orderedAssessments = buildOrderedAssessments();

  if (isLoading) {
    return (
      <div className="student-exams-page">
        <StudentSidebarShell />
        <div className="loading-container">Đang tải...</div>
      </div>
    );
  }

  return (
    <div className="student-exams-page">
      <StudentSidebarShell />
      <div className="exams-container">
        <div className="exams-header">
          <h2>Danh sách kỳ thi</h2>
          <div className="filter-section">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="subject-filter"
            >
              <option value="All">Tất cả môn học</option>
              <option value="Toán">Toán học</option>
              <option value="Vật Lý">Vật Lý</option>
              <option value="Hóa Học">Hóa Học</option>
              <option value="Tiếng Anh">Tiếng Anh</option>
            </select>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="exams-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Tên kỳ thi</th>
                <th>Bắt đầu</th>
                <th>Kết thúc</th>
                <th>Thời gian</th>
                <th>Trạng thái</th>
                <th className="text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {orderedAssessments.map((examRow, idx) => {
                const isActive = examRow.status === 'ongoing';
                const isDone = examRow.status === 'completed';
                const isClosed = examRow.status === 'finished';

                return (
                  <tr key={examRow._id} className={`exam-row ${isDone ? 'row-completed' : ''}`}>
                    <td>{idx + 1}</td>
                    <td className="exam-title">{examRow.title}</td>
                    <td>{new Date(examRow.startTime).toLocaleString('vi-VN')}</td>
                    <td>{new Date(examRow.endTime).toLocaleString('vi-VN')}</td>
                    <td>{examRow.durationMinutes ? `${examRow.durationMinutes} phút` : `${examRow.questions?.length * 2 || 0} phút`}</td>
                    <td>
                      <span className={`status-badge ${examRow.status}`}>
                        {isDone ? '✓ Đã hoàn thành' : isActive ? '● Đang diễn ra' : isClosed ? 'Đã kết thúc' : 'Chưa mở'}
                      </span>
                    </td>
                    <td className="text-center">
                      <div className="action-wrapper">
                        {isDone ? (
                          <button
                            className="btn-join btn-view-result"
                            onClick={() => routerNavigate('/student/history')}
                          >
                            Xem lại
                          </button>
                        ) : (
                          <button
                            className={`btn-join ${!isActive ? 'disabled' : ''}`}
                            disabled={!isActive}
                            onClick={() => routerNavigate(`/student/exam-detail/${examRow._id}`)}
                          >
                            {isActive ? 'Tham gia' : isClosed ? 'Đã kết thúc' : 'Chưa mở'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {orderedAssessments.length === 0 && (
            <div className="no-data">Không có kỳ thi nào phù hợp.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentAssessmentListPage;
