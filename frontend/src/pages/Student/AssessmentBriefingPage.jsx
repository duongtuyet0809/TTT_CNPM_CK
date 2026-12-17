import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import StudentSidebarShell from '../../components/StudentSidebarShell';
import './AssessmentBriefingPage.css';

function AssessmentBriefingPage() {
  const { id } = useParams();
  const routerNavigate = useNavigate();
  const [assessmentDoc, setAssessmentDoc] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:5001/api/exams')
      .then((res) => res.json())
      .then((examList) => {
        const matchedExam = examList.find((item) => item._id === id);
        setAssessmentDoc(matchedExam);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setIsLoading(false);
      });
  }, [id]);

  if (isLoading) {
    return (
      <div className="instruction-page">
        <StudentSidebarShell />
        <div className="loading-state">Đang tải thông tin...</div>
      </div>
    );
  }

  if (!assessmentDoc) {
    return (
      <div className="instruction-page">
        <StudentSidebarShell />
        <div className="error-state">Không tìm thấy bài thi!</div>
      </div>
    );
  }

  return (
    <div className="instruction-page">
      <StudentSidebarShell />
      <div className="instruction-container">
        <div className="instruction-card">
          <div className="ins-header">
            <span className="ins-badge">Thông tin bài thi</span>
            <h1>{assessmentDoc.title}</h1>
            <p className="ins-desc">{assessmentDoc.description || 'Không có mô tả cho bài thi này.'}</p>
          </div>

          <div className="ins-content">
            <div className="ins-grid">
              <div className="ins-item">
                <span className="label">Số câu hỏi</span>
                <span className="value">{assessmentDoc.questions.length} câu</span>
              </div>
              <div className="ins-item">
                <span className="label">Thời gian làm bài</span>
                <span className="value">
                  {assessmentDoc.durationMinutes ? `${assessmentDoc.durationMinutes} phút` : `${assessmentDoc.questions.length * 2} phút`}
                </span>
              </div>
              <div className="ins-item">
                <span className="label">Hình thức</span>
                <span className="value">Trắc nghiệm</span>
              </div>
            </div>

            <div className="rules-section">
              <h3>⚠️ Quy định phòng thi:</h3>
              <ul>
                <li>Đảm bảo kết nối mạng ổn định trong suốt quá trình làm bài.</li>
                <li>Không thoát trình duyệt hoặc tải lại trang khi chưa nộp bài.</li>
                <li>Bài làm sẽ tự động nộp khi hết thời gian quy định.</li>
                <li>Mỗi câu hỏi chỉ có duy nhất một đáp án đúng.</li>
              </ul>
            </div>
          </div>

          <div className="ins-footer">
            <button className="btn-back" onClick={() => routerNavigate('/student/join')}>
              Quay lại
            </button>
            <button className="btn-start" onClick={() => routerNavigate(`/student/take-exam/${id}`)}>
              Bắt đầu làm bài ngay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AssessmentBriefingPage;
