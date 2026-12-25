import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import StudentSidebarShell from '../../components/StudentSidebarShell';
import './EnrollClassroomPage.css';

function EnrollClassroomPage() {
  const [classCodeInput, setClassCodeInput] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState('');
  const [enrolledClasses, setEnrolledClasses] = useState([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);
  const [leavingClassId, setLeavingClassId] = useState('');

  const fetchEnrolledClasses = useCallback(async () => {
    try {
      const authToken = localStorage.getItem('token');
      const res = await axios.get('http://localhost:5001/api/classes/student', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      setEnrolledClasses(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Lỗi tải danh sách lớp đã tham gia:', err);
      setEnrolledClasses([]);
    } finally {
      setIsLoadingClasses(false);
    }
  }, []);

  useEffect(() => {
    let activeMount = true;
    const authToken = localStorage.getItem('token');
    axios
      .get('http://localhost:5001/api/classes/student', {
        headers: { Authorization: `Bearer ${authToken}` }
      })
      .then((res) => {
        if (activeMount) {
          setEnrolledClasses(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch((err) => {
        console.error('Lỗi tải danh sách lớp đã tham gia:', err);
        if (activeMount) setEnrolledClasses([]);
      })
      .finally(() => {
        if (activeMount) setIsLoadingClasses(false);
      });

    return () => {
      activeMount = false;
    };
  }, []);

  const refreshStudentExamsCache = async () => {
    try {
      const authToken = localStorage.getItem('token');
      const cachedRaw = localStorage.getItem('currentUser');
      const account = cachedRaw ? JSON.parse(cachedRaw) : null;
      if (authToken && account) {
        await fetch(`http://localhost:5001/api/exams/student/${account.id || account._id}`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
      }
    } catch {
      // Ignore background refresh errors
    }
  };

  const submitClassEnrollment = async (event) => {
    event.preventDefault();
    const cleanedCode = classCodeInput.trim().toUpperCase();
    if (!cleanedCode) {
      setFeedbackBanner('❌ Vui lòng nhập mã lớp gồm 6 ký tự.');
      return;
    }
    try {
      const authToken = localStorage.getItem('token');
      const res = await axios.post(
        'http://localhost:5001/api/classes/join',
        { joinCode: cleanedCode },
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      setFeedbackBanner(`✅ ${res.data.message}: ${res.data.className}`);
      setClassCodeInput('');
      await fetchEnrolledClasses();
      refreshStudentExamsCache();
    } catch (err) {
      setFeedbackBanner(`❌ ${err.response?.data?.message || 'Lỗi tham gia lớp'}`);
    }
  };

  const handleLeaveClass = async (classItem) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn rời khỏi lớp ${classItem.className}? Các đề thi của lớp này sẽ không còn hiển thị.`
    );
    if (!confirmed) return;

    setLeavingClassId(classItem._id);
    try {
      const authToken = localStorage.getItem('token');
      const res = await axios.post(
        `http://localhost:5001/api/classes/${classItem._id}/leave`,
        {},
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      setEnrolledClasses((prev) => prev.filter((item) => item._id !== classItem._id));
      setFeedbackBanner(`✅ ${res.data.message || `Đã rời khỏi lớp ${classItem.className}`}`);
      refreshStudentExamsCache();
    } catch (err) {
      setFeedbackBanner(`❌ ${err.response?.data?.message || 'Không thể rời khỏi lớp học'}`);
    } finally {
      setLeavingClassId('');
    }
  };

  return (
    <div className="join-class-container">
      <StudentSidebarShell />
      <div className="join-page-wrapper">
        <div className="join-card">
          <h2>Gia nhập lớp học</h2>
          <p>Nhập mã lớp gồm 6 ký tự để bắt đầu tham gia các bài kiểm tra.</p>

          <form onSubmit={submitClassEnrollment}>
            <input
              className="join-input"
              type="text"
              maxLength="6"
              placeholder="MÃ LỚP (VD: AB1234)"
              value={classCodeInput}
              onChange={(e) => setClassCodeInput(e.target.value)}
            />
            <button type="submit" className="join-button">
              XÁC NHẬN THAM GIA
            </button>
          </form>

          {feedbackBanner && (
            <div className={`message-box ${feedbackBanner.includes('✅') ? 'message-success' : 'message-error'}`}>
              {feedbackBanner}
            </div>
          )}
        </div>

        <section className="enrolled-classes-section">
          <div className="enrolled-section-header">
            <h3>Các lớp học đã tham gia ({enrolledClasses.length})</h3>
            <p>Quản lý danh sách lớp hiện tại của bạn. Khi rời lớp, các đề thi thuộc lớp đó sẽ không còn hiển thị.</p>
          </div>

          {isLoadingClasses ? (
            <div className="enrolled-empty-box">Đang tải danh sách lớp học...</div>
          ) : enrolledClasses.length === 0 ? (
            <div className="enrolled-empty-box">
              Bạn chưa tham gia lớp học nào. Hãy nhập mã lớp phía trên để bắt đầu!
            </div>
          ) : (
            <div className="enrolled-classes-grid">
              {enrolledClasses.map((cls) => (
                <div key={cls._id} className="enrolled-class-card">
                  <div className="enrolled-card-top">
                    <h4>{cls.className}</h4>
                    <code className="enrolled-code-pill">{cls.joinCode}</code>
                  </div>
                  <div className="enrolled-card-meta">
                    <div>
                      <span>Giáo viên:</span> <strong>{cls.teacherName}</strong>
                    </div>
                    <div>
                      <span>Thành viên:</span> <strong>{cls.studentCount} học sinh</strong>
                    </div>
                    <div>
                      <span>Đề thi:</span>{' '}
                      <strong>
                        {cls.openExams} đang mở / {cls.totalExams} đã giao
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-leave-class"
                    disabled={leavingClassId === cls._id}
                    onClick={() => handleLeaveClass(cls)}
                  >
                    {leavingClassId === cls._id ? 'Đang xử lý...' : 'Rời lớp'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default EnrollClassroomPage;
