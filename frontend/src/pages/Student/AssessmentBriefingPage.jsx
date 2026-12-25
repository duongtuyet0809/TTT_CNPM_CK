import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import StudentSidebarShell from '../../components/StudentSidebarShell';
import './AssessmentBriefingPage.css';

function AssessmentBriefingPage() {
  const { id } = useParams();
  const routerNavigate = useNavigate();
  const [assessmentDoc, setAssessmentDoc] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentNow] = useState(() => Date.now());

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

  const openTimeMs = new Date(assessmentDoc.startTime).getTime();
  const closeTimeMs = new Date(assessmentDoc.endTime).getTime();
  const isNotOpenYet = currentNow < openTimeMs;
  const isExpired = currentNow >= closeTimeMs;
  const canStartExam = !isNotOpenYet && !isExpired;
  const statusLabel = isNotOpenYet ? 'Chưa mở' : isExpired ? 'Đã kết thúc' : 'Đang diễn ra';

  return (
    <div className="instruction-page">
      <StudentSidebarShell />
      <div className="instruction-container">
        <div className="instruction-card">
          <div className="ins-header">
            <span className="ins-badge">Thông tin bài thi • {statusLabel}</span>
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
                <span className="label">Trạng thái</span>
                <span className="value">{statusLabel}</span>
              </div>
            </div>

            {!canStartExam && (
              <div
                style={{
                  marginTop: '14px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: isExpired ? '#fef2f2' : '#fffbeb',
                  color: isExpired ? '#b91c1c' : '#92400e',
                  border: `1px solid ${isExpired ? '#fecaca' : '#fcd34d'}`,
                  fontWeight: 600,
                  fontSize: '14px'
                }}
              >
                {isNotOpenYet
                  ? `Kỳ thi chưa mở (mở lúc ${new Date(assessmentDoc.startTime).toLocaleString('vi-VN')}). Nút bắt đầu hiện đang bị khóa.`
                  : `Kỳ thi đã kết thúc lúc ${new Date(assessmentDoc.endTime).toLocaleString('vi-VN')}. Không thể bắt đầu làm bài mới.`}
              </div>
            )}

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
            <button
              className="btn-start"
              disabled={!canStartExam}
              style={!canStartExam ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
              onClick={() => routerNavigate(`/student/take-exam/${id}`)}
            >
              {isNotOpenYet ? 'Chưa mở' : isExpired ? 'Đã kết thúc' : 'Bắt đầu làm bài ngay'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AssessmentBriefingPage;
