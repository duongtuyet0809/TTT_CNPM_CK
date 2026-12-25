import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import './AdminAssessmentListPage.css';

function AdminAssessmentListPage() {
  const routerNavigate = useNavigate();
  const [assessmentRows, setAssessmentRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [queryFilters, setQueryFilters] = useState({ title: '', subject: '', grade: '', status: '' });

  const loadAssessments = useCallback(async () => {
    setIsLoading(true);
    try {
      const searchParams = new URLSearchParams();
      Object.keys(queryFilters).forEach((key) => {
        if (queryFilters[key]) searchParams.append(key, queryFilters[key]);
      });
      const res = await fetch(`http://localhost:5001/api/exams?${searchParams.toString()}`);
      const payload = await res.json();
      setAssessmentRows(payload);
    } catch (err) {
      console.error('Lỗi khi tải danh sách bài thi', err);
    } finally {
      setIsLoading(false);
    }
  }, [queryFilters]);

  useEffect(() => {
    let activeMount = true;
    fetch('http://localhost:5001/api/exams?')
      .then((res) => res.json())
      .then((payload) => {
        if (activeMount) setAssessmentRows(payload);
      })
      .catch((err) => console.error('Lỗi khi tải danh sách bài thi', err))
      .finally(() => {
        if (activeMount) setIsLoading(false);
      });
    return () => {
      activeMount = false;
    };
  }, []);

  const removeAssessment = async (examId) => {
    if (!window.confirm('Bạn có chắc muốn xóa bài thi này không?')) return;
    try {
      const authToken = localStorage.getItem('token');
      const reqHeaders = {};
      if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;
      let res = await fetch(`http://localhost:5001/api/admin/exams/${examId}`, {
        method: 'DELETE',
        headers: reqHeaders
      });
      if (res.status === 409) {
        const warnData = await res.json();
        if (!window.confirm(`⚠️ CẢNH BÁO: ${warnData.message}`)) return;
        res = await fetch(`http://localhost:5001/api/admin/exams/${examId}?force=true`, {
          method: 'DELETE',
          headers: reqHeaders
        });
      }
      if (!res.ok) throw new Error('Xóa thất bại');
      setAssessmentRows((prev) => prev.filter((item) => item._id !== examId));
    } catch (err) {
      console.error(err);
      alert('Không thể xóa bài thi');
    }
  };

  return (
    <div className="admin-bg">
      <AdminSidebarShell />
      <div className="admin-exams-container">
        <div className="exams-header">
          <h2>Danh sách bài thi</h2>
        </div>

        <div className="exams-filters">
          <input placeholder="Tìm theo tiêu đề" value={queryFilters.title} onChange={(e) => setQueryFilters({ ...queryFilters, title: e.target.value })} />
          <input placeholder="Môn" value={queryFilters.subject} onChange={(e) => setQueryFilters({ ...queryFilters, subject: e.target.value })} />
          <input placeholder="Khối" value={queryFilters.grade} onChange={(e) => setQueryFilters({ ...queryFilters, grade: e.target.value })} />
          <select value={queryFilters.status} onChange={(e) => setQueryFilters({ ...queryFilters, status: e.target.value })}>
            <option value="">Tất cả</option>
            <option value="Đang diễn ra">Đang diễn ra</option>
            <option value="Đã kết thúc">Đã kết thúc</option>
          </select>
          <button onClick={loadAssessments}>Lọc</button>
        </div>

        {isLoading ? (
          <div className="modern-card" style={{ padding: 28, color: 'var(--text-muted)' }}>Đang tải...</div>
        ) : (
          <div className="modern-table-card">
            <table className="exams-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Tên bài thi</th>
                  <th>Môn/Khối</th>
                  <th>Thời gian (phút)</th>
                  <th>Trạng thái</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {assessmentRows.map((examItem, idx) => (
                  <tr key={examItem._id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{examItem.title}</td>
                    <td>{examItem.subject || '-'} / {examItem.grade || '-'}</td>
                    <td>{examItem.durationMinutes || '—'}</td>
                    <td>{examItem.status}</td>
                    <td>
                      <div className="admin-exam-actions">
                        <button className="btn-exam-results" onClick={() => routerNavigate(`/admin/exams/${examItem._id}/results`)}>Kết quả</button>
                        <button className="btn-delete" onClick={() => removeAssessment(examItem._id)}>Xóa</button>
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

export default AdminAssessmentListPage;
