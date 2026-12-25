import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FormulaText from '../../components/FormulaText';
import { exportSingleResultCsv, exportSingleResultExcel, resolveStudentFullName } from '../../utils/exportHelper';
import './SubmissionReviewPage.css';
import './ExamSessionPage.css';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function SubmissionReviewPage() {
  const { id } = useParams();
  const routerNavigate = useNavigate();
  const [submissionDoc, setSubmissionDoc] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const currentAccount = (() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    let activeMount = true;
    const loadSubmissionDetail = async () => {
      setIsLoading(true);
      setErrorMessage('');
      try {
        const authToken = localStorage.getItem('token');
        const reqHeaders = {};
        if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;

        const res = await fetch(`http://localhost:5001/api/results/${id}`, {
          headers: reqHeaders
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(payload?.message || 'Không lấy được dữ liệu chi tiết bài làm');
        }
        if (activeMount) setSubmissionDoc(payload);
      } catch (err) {
        console.error('Failed to fetch result', err);
        if (activeMount) {
          setSubmissionDoc(null);
          setErrorMessage(err.message || 'Không tìm thấy chi tiết bài làm này');
        }
      } finally {
        if (activeMount) setIsLoading(false);
      }
    };
    loadSubmissionDetail();
    return () => {
      activeMount = false;
    };
  }, [id]);

  const handleGoBack = () => {
    if (currentAccount?.role === 'teacher') {
      routerNavigate('/teacher/history');
    } else if (currentAccount?.role === 'admin') {
      routerNavigate(-1);
    } else {
      routerNavigate('/student/history');
    }
  };

  if (isLoading) return <div className="take-exam-loading">Đang tải chi tiết bài làm...</div>;
  if (!submissionDoc) {
    return (
      <div className="take-exam-error" style={{ flexDirection: 'column', gap: 16 }}>
        <div>{errorMessage || 'Không tìm thấy chi tiết bài làm này'}</div>
        <button type="button" className="btn-review-back" style={{ maxWidth: 240 }} onClick={handleGoBack}>
          ← Quay lại
        </button>
      </div>
    );
  }

  const examData = submissionDoc.exam || { questions: [] };
  const recordedAnswers = submissionDoc.answers || [];
  const questionTotal = submissionDoc.totalQuestions || examData.questions.length;
  const studentHoTen = resolveStudentFullName(submissionDoc);

  const detailItems =
    Array.isArray(submissionDoc.chiTietBaiLam) && submissionDoc.chiTietBaiLam.length > 0
      ? submissionDoc.chiTietBaiLam
      : examData.questions.map((questionItem, qIdx) => {
          const ansEntry = recordedAnswers[qIdx] || {
            selectedOption: -1,
            correctOption: questionItem.correctOption,
            isCorrect: false
          };
          const selectedIdx = typeof ansEntry.selectedOption === 'number' ? ansEntry.selectedOption : -1;
          const correctIdx = typeof questionItem.correctOption === 'number' ? questionItem.correctOption : ansEntry.correctOption;
          return {
            questionNumber: qIdx + 1,
            questionText: questionItem.questionText,
            options: questionItem.options || [],
            selectedOption: selectedIdx,
            correctOption: correctIdx,
            dapAnDaChon:
              selectedIdx >= 0 && questionItem.options?.[selectedIdx] !== undefined
                ? `${OPTION_LETTERS[selectedIdx]}. ${questionItem.options[selectedIdx]}`
                : 'Chưa chọn',
            dapAnDung:
              correctIdx >= 0 && questionItem.options?.[correctIdx] !== undefined
                ? `${OPTION_LETTERS[correctIdx]}. ${questionItem.options[correctIdx]}`
                : '',
            isCorrect: Boolean(ansEntry.isCorrect)
          };
        });

  return (
    <div className="take-exam-shell">
      <div className="take-exam-page">
        <div className="exam-main">
          <div className="exam-title-bar">
            <div className="exam-title-meta">
              <span className="exam-count-pill">Chi tiết bài làm</span>
              <span className="exam-student-pill">Học sinh: {studentHoTen}</span>
            </div>
            <h2>{examData.title || 'Đề thi'}</h2>
            {examData.description && (
              <p style={{ color: 'var(--text-secondary)', fontSize: 14.5, margin: 0 }}>{examData.description}</p>
            )}
          </div>

          <div className="questions-container">
            {detailItems.map((item, qIdx) => {
              const isCorrect = Boolean(item.isCorrect);
              return (
                <div
                  key={qIdx}
                  id={`review-question-${qIdx}`}
                  className={`question-card ${isCorrect ? 'review-card-correct' : 'review-card-wrong'}`}
                >
                  <div className="question-card-header">
                    <span className="question-num-badge">Câu {item.questionNumber || qIdx + 1}</span>
                    <span
                      className={`question-status-tag ${isCorrect ? 'done' : ''}`}
                      style={{ color: isCorrect ? '#059669' : '#dc2626' }}
                    >
                      {isCorrect ? '✓ Trả lời đúng' : '✕ Trả lời sai'}
                    </span>
                  </div>
                  <p className="question-text"><FormulaText text={item.questionText} /></p>
                  <div className="options-list">
                    {(item.options || []).map((optLabel, oIdx) => {
                      const wasSelected = item.selectedOption === oIdx;
                      const isRightOption = item.correctOption === oIdx;
                      const optionClasses = `option-item ${isRightOption ? 'correct' : ''} ${wasSelected && !isRightOption ? 'wrong' : ''} ${wasSelected ? 'selected' : ''}`;
                      return (
                        <div key={oIdx} className={optionClasses}>
                          <div className="option-letter">{OPTION_LETTERS[oIdx] || String.fromCharCode(65 + oIdx)}</div>
                          <div className="option-text"><FormulaText text={optLabel} /></div>
                          {wasSelected && (
                            <span className={`review-tag ${isRightOption ? 'correct' : 'wrong'}`}>
                              {isRightOption ? 'Học sinh chọn (Đúng)' : 'Học sinh chọn (Sai)'}
                            </span>
                          )}
                          {isRightOption && !wasSelected && (
                            <span className="review-tag correct">Đáp án đúng</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="review-answer-summary">
                    <span>
                      <strong>Đáp án đã chọn:</strong>{' '}
                      <FormulaText text={item.dapAnDaChon || 'Chưa chọn'} />
                    </span>
                    <span>
                      <strong>Đáp án đúng:</strong>{' '}
                      <FormulaText text={item.dapAnDung || '—'} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="exam-sidebar">
          <div className="timer-box">
            <span className="timer-label">Kết quả bài thi</span>
            <div className="review-student-name">{studentHoTen}</div>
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
              {detailItems.map((item, idx) => {
                const answeredRight = Boolean(item.isCorrect);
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

          <button
            type="button"
            className="btn-review-export"
            onClick={() => exportSingleResultExcel(submissionDoc)}
          >
            Xuất Excel kết quả này (.xlsx)
          </button>

          <button
            type="button"
            className="btn-review-export-csv"
            onClick={() => exportSingleResultCsv(submissionDoc)}
          >
            Xuất CSV chi tiết (UTF-8)
          </button>

          <button type="button" className="btn-review-back" onClick={handleGoBack}>
            ← Quay lại
          </button>
        </aside>
      </div>
    </div>
  );
}

export default SubmissionReviewPage;
