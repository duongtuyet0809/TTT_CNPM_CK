import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import './QuestionAuthorPage.css';

function ClassroomManagerPage() {
  const [classroomList, setClassroomList] = useState([]);
  const [classroomTitleInput, setClassroomTitleInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const routerNavigate = useNavigate();

  const loadTeacherClassrooms = useCallback(async () => {
    try {
      const authToken = localStorage.getItem('token');
      const res = await fetch('http://localhost:5001/api/classes', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const payload = await res.json();
        setClassroomList(payload);
      }
      setIsLoading(false);
    } catch {
      setErrorMessage('Lỗi khi tải danh sách lớp');
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let activeMount = true;
    const authToken = localStorage.getItem('token');
    fetch('http://localhost:5001/api/classes', {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(async (res) => (res.ok ? res.json() : []))
      .then((payload) => {
        if (activeMount) {
          setClassroomList(payload);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (activeMount) {
          setErrorMessage('Lỗi khi tải danh sách lớp');
          setIsLoading(false);
        }
      });
    return () => {
      activeMount = false;
    };
  }, []);

  const submitNewClassroom = async (event) => {
    event.preventDefault();
    if (!classroomTitleInput.trim()) return alert('Vui lòng nhập tên lớp');

    try {
      const authToken = localStorage.getItem('token');
      const res = await fetch('http://localhost:5001/api/classes/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ className: classroomTitleInput })
      });

      if (res.ok) {
        setClassroomTitleInput('');
        loadTeacherClassrooms();
        alert('Tạo lớp thành công!');
      } else {
        const errPayload = await res.json();
        alert(`Lỗi: ${errPayload.message}`);
      }
    } catch {
      alert('Không thể kết nối đến máy chủ');
    }
  };

  return (
    <div className="teacher-bg">
      <TeacherSidebarShell />
      <div className="create-exam-container">
        <div className="page-header">
          <h2>Quản Lý Lớp Học &amp; Phân Quyền</h2>
        </div>

        {errorMessage && <div className="msg-box error">{errorMessage}</div>}

        <div className="manage-classes-grid">
          <div className="settings-card">
            <h3 className="card-title">Tạo Lớp Mới</h3>
            <form onSubmit={submitNewClassroom}>
              <div className="form-group">
                <label className="form-label">Tên lớp (VD: Toán 12A1)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nhập tên lớp..."
                  value={classroomTitleInput}
                  onChange={(e) => setClassroomTitleInput(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-save-question">
                TẠO LỚP
              </button>
            </form>
          </div>

          <div className="bank-card">
            <h3 className="card-title">Danh Sách Lớp ({classroomList.length})</h3>

            {isLoading ? (
              <p style={{ color: 'var(--text-muted)' }}>Đang tải...</p>
            ) : (
              <div className="modern-table-scroll">
                <table className="modern-inner-table">
                  <thead>
                    <tr>
                      <th>Tên Lớp</th>
                      <th>Mã Lớp</th>
                      <th>Hành động</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classroomList.map((classroom) => (
                      <tr key={classroom._id}>
                        <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{classroom.className}</td>
                        <td>
                          <code className="join-code-pill">{classroom.joinCode}</code>
                        </td>
                        <td>
                          <button
                            className="btn-class-detail"
                            onClick={() => routerNavigate(`/teacher/class/${classroom._id}`)}
                          >
                            Xem chi tiết &amp; Thêm SV
                          </button>
                        </td>
                      </tr>
                    ))}
                    {classroomList.length === 0 && (
                      <tr>
                        <td colSpan={3} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                          Chưa có lớp học nào.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClassroomManagerPage;
