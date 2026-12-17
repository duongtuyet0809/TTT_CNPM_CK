import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FormulaText from '../../components/FormulaText';
import './SubmissionReviewPage.css';
import './ExamSessionPage.css';

function SubmissionReviewPage() {
  const { id } = useParams();
  const routerNavigate = useNavigate();
  const [submissionDoc, setSubmissionDoc] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [focusedIndex, setFocusedIndex] = useState(0);

  useEffect(() => {
    const loadSubmissionDetail = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/results/${id}`);
        if (!res.ok) throw new Error('Không lấy được dữ liệu');
        const payload = await res.json();
        setSubmissionDoc(payload);
      } catch (err) {
        console.error('Failed to fetch result', err);
        setSubmissionDoc(null);
      }
      setIsLoading(false);
    };
    loadSubmissionDetail();
  }, [id]);

  if (isLoading) return <div className="take-exam-loading">Đang tải lịch sử...</div>;
  if (!submissionDoc) return <div className="take-exam-error">Không tìm thấy lịch sử này</div>;

  const examData = submissionDoc.exam || { questions: [] };
  const recordedAnswers = submissionDoc.answers || [];
  const questionTotal = submissionDoc.totalQuestions || examData.questions.length;

  return (
    <div className="take-exam-shell">
      <div className="take-exam-page">
        <div className="exam-main">
          <div className="exam-title-bar">
            <div className="exam-title-meta">
              <span className="exam-count-pill">Xem lại bài làm</span>
            </div>
            <h2>{examData.title || 'Đề thi'}</h2>
            {examData.description && (
              <p style={{ color: 'var(--text-secondary)', fontSize: 14.5, margin: 0 }}>{examData.description}</p>
            )}
          </div>

          <div className="questions-container">
            {examData.questions.map((questionItem, qIdx) => {
              const answerEntry = recordedAnswers[qIdx] || {
                selectedOption: -1,
                correctOption: questionItem.correctOption
              };
              return (
                <div key={qIdx} id={`review-question-${qIdx}`} className="question-card">
                  <div className="question-card-header">
                    <span className="question-num-badge">Câu {qIdx + 1}</span>
                    <span
                      className={`question-status-tag ${answerEntry.isCorrect ? 'done' : ''}`}
                      style={{ color: answerEntry.isCorrect ? '#059669' : '#dc2626' }}
                    >
                      {answerEntry.isCorrect ? '✓ Trả lời đúng' : '✕ Chưa chính xác'}
                    </span>
                  </div>
                  <p className="question-text"><FormulaText text={questionItem.questionText} /></p>
                  <div className="options-list">
                    {questionItem.options.map((optLabel, oIdx) => {
                      const wasSelected = answerEntry.selectedOption === oIdx;
                      const isRightOption = questionItem.correctOption === oIdx || answerEntry.correctOption === oIdx;
                      const optionClasses = `option-item ${isRightOption ? 'correct' : ''} ${wasSelected && !isRightOption ? 'wrong' : ''} ${wasSelected ? 'selected' : ''}`;
                      return (
                        <div key={oIdx} className={optionClasses}>
                          <div className="option-letter">{String.fromCharCode(65 + oIdx)}</div>
                          <div className="option-text"><FormulaText text={optLabel} /></div>
                          {wasSelected && (
                            <span className={`review-tag ${isRightOption ? 'correct' : 'wrong'}`}>
                              {isRightOption ? 'Đúng' : 'Đáp án của bạn'}
                            </span>
                          )}
                          {isRightOption && (
                            <span className="review-tag correct">Đáp án đúng</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="exam-sidebar">
          <div className="timer-box">
            <span className="timer-label">Kết quả bài thi</span>
            <div className="time-display">{submissionDoc.score} / 10</div>
            <div className="time-info" style={{ fontWeight: 700, color: '#ffffff', marginTop: 10 }}>
              {submissionDoc.correctCount}/{questionTotal} câu đúng
            </div>
            <div className="time-info">
              {new Date(submissionDoc.completedAt).toLocaleString('vi-VN')}
            </div>
          </div>

          <div className="question-nav">
            <div className="question-nav-header">
              <h3>Danh sách câu hỏi</h3>
              <span>{submissionDoc.correctCount}/{questionTotal}</span>
            </div>
            <div className="nav-grid">
              {examData.questions.map((_, idx) => {
                const answerEntry = recordedAnswers[idx] || {};
                const answeredRight = answerEntry.isCorrect;
                return (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => {
                      setFocusedIndex(idx);
                      const cardEl = document.getElementById(`review-question-${idx}`);
                      if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className={`nav-item ${answeredRight ? 'review-correct' : 'review-wrong'} ${focusedIndex === idx ? 'selected' : ''}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <button type="button" className="btn-review-back" onClick={() => routerNavigate('/student/history')}>
            ← Quay lại lịch sử thi
          </button>
        </aside>
      </div>
    </div>
  );
}

export default SubmissionReviewPage;
