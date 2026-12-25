import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import 'katex/dist/katex.min.css';
import FormulaText from '../../components/FormulaText';
import './ExamSessionPage.css';

const randomizeList = (sourceList) => {
  const cloned = [...sourceList];
  for (let idx = cloned.length - 1; idx > 0; idx--) {
    const swapIdx = Math.floor(Math.random() * (idx + 1));
    [cloned[idx], cloned[swapIdx]] = [cloned[swapIdx], cloned[idx]];
  }
  return cloned;
};

function ExamSessionPage() {
  const { id } = useParams();
  const routerNavigate = useNavigate();
  const [assessmentDoc, setAssessmentDoc] = useState(null);
  const [pickedOptions, setPickedOptions] = useState({});
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [renderedItems, setRenderedItems] = useState([]);
  const [accessBlockedReason, setAccessBlockedReason] = useState('');

  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [alertVisible, setAlertVisible] = useState(false);
  const [submitConfirmVisible, setSubmitConfirmVisible] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const draftStorageKey = `draft_exam_${id}`;

  const persistDraftSnapshot = useCallback(
    (nextAnswers, nextTime, nextQuestions, nextWarnings) => {
      if (nextQuestions.length > 0 && nextTime > 0) {
        localStorage.setItem(
          draftStorageKey,
          JSON.stringify({
            answers: nextAnswers,
            timeLeft: nextTime,
            displayQuestions: nextQuestions,
            cheatWarnings: nextWarnings
          })
        );
      }
    },
    [draftStorageKey]
  );

  useEffect(() => {
    const onTabVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchCount((prev) => prev + 1);
        setAlertVisible(true);
      }
    };
    document.addEventListener('visibilitychange', onTabVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onTabVisibilityChange);
  }, []);

  useEffect(() => {
    fetch('http://localhost:5001/api/exams')
      .then((res) => res.json())
      .then((examList) => {
        const matchedExam = examList.find((item) => item._id === id);
        if (matchedExam) {
          const nowMs = Date.now();
          const openMs = new Date(matchedExam.startTime).getTime();
          const closeMs = new Date(matchedExam.endTime).getTime();

          if (nowMs < openMs) {
            setAccessBlockedReason('Kỳ thi chưa mở. Vui lòng quay lại khi đến giờ làm bài.');
            setIsLoading(false);
            return;
          }

          if (nowMs >= closeMs) {
            setAccessBlockedReason('Kỳ thi đã kết thúc. Không thể bắt đầu làm bài mới.');
            setIsLoading(false);
            return;
          }

          setAssessmentDoc(matchedExam);

          const savedDraftRaw = localStorage.getItem(draftStorageKey);
          if (savedDraftRaw) {
            const parsedDraft = JSON.parse(savedDraftRaw);
            setPickedOptions(parsedDraft.answers || {});
            setSecondsRemaining(parsedDraft.timeLeft);
            setRenderedItems(parsedDraft.displayQuestions || []);
            setTabSwitchCount(parsedDraft.cheatWarnings || 0);
          } else {
            const totalMinutes = matchedExam.durationMinutes && matchedExam.durationMinutes > 0
              ? matchedExam.durationMinutes
              : 45;
            setSecondsRemaining(totalMinutes * 60);

            let preparedList = matchedExam.questions.map((questionItem, qIdx) => ({
              ...questionItem,
              originalQIdx: qIdx,
              displayOptions: questionItem.options.map((optLabel, oIdx) => ({
                text: optLabel,
                originalOIdx: oIdx
              }))
            }));

            if (matchedExam.randomizeQuestions) {
              preparedList = randomizeList(preparedList).map((questionItem) => ({
                ...questionItem,
                displayOptions: randomizeList(questionItem.displayOptions)
              }));
            }
            setRenderedItems(preparedList);
          }
        }
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, [id, draftStorageKey]);

  useEffect(() => {
    if (!isLoading && renderedItems.length > 0 && secondsRemaining > 0 && !isSending) {
      persistDraftSnapshot(pickedOptions, secondsRemaining, renderedItems, tabSwitchCount);
    }
  }, [pickedOptions, secondsRemaining, renderedItems, tabSwitchCount, isLoading, isSending, persistDraftSnapshot]);

  const submitAttempt = useCallback(async () => {
    setSubmitConfirmVisible(false);
    setIsSending(true);

    const cachedRaw = localStorage.getItem('currentUser');
    if (!cachedRaw) {
      alert('Hết phiên làm việc, vui lòng đăng nhập lại');
      setIsSending(false);
      return;
    }
    const account = JSON.parse(cachedRaw);

    const submissionBody = {
      examId: id,
      studentId: account.id || account._id,
      hoTen: account.hoTen || account.name || '',
      studentAnswers: pickedOptions
    };

    try {
      const res = await fetch('http://localhost:5001/api/results/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submissionBody)
      });

      const responseData = await res.json();
      if (res.ok) {
        localStorage.removeItem(draftStorageKey);
        const correctSummary =
          responseData.correctCount !== undefined && responseData.totalQuestions !== undefined
            ? `\nSố câu đúng: ${responseData.correctCount}/${responseData.totalQuestions}`
            : '';
        alert(`Nộp bài thành công!\nĐiểm của bạn: ${responseData.score} / 10${correctSummary}\nSố lần cảnh báo gian lận: ${tabSwitchCount}`);
        routerNavigate('/student/join');
      } else {
        alert(responseData.message || 'Lỗi khi nộp bài');
        setIsSending(false);
      }
    } catch {
      alert('Không thể kết nối đến máy chủ');
      setIsSending(false);
    }
  }, [id, pickedOptions, draftStorageKey, tabSwitchCount, routerNavigate]);

  useEffect(() => {
    if (!isLoading && secondsRemaining > 0 && !alertVisible) {
      const countdownInterval = setInterval(() => setSecondsRemaining((prev) => prev - 1), 1000);
      return () => clearInterval(countdownInterval);
    }
    if (secondsRemaining <= 0 && !isLoading && assessmentDoc && !isSending) {
      const autoSubmitTimer = setTimeout(() => {
        submitAttempt();
      }, 0);
      return () => clearTimeout(autoSubmitTimer);
    }
    return undefined;
  }, [secondsRemaining, isLoading, assessmentDoc, alertVisible, isSending, submitAttempt]);

  if (isLoading) return <div className="take-exam-loading">Đang tải đề thi...</div>;
  if (accessBlockedReason) {
    return (
      <div className="take-exam-error" style={{ flexDirection: 'column', gap: 16 }}>
        <div>{accessBlockedReason}</div>
        <button
          type="button"
          className="btn-submit-exam"
          style={{ maxWidth: 240 }}
          onClick={() => routerNavigate('/student/join')}
        >
          ← Quay lại danh sách kỳ thi
        </button>
      </div>
    );
  }
  if (!assessmentDoc) return <div className="take-exam-error">Không tìm thấy đề thi</div>;

  const completedQuestionTotal = renderedItems.filter(
    (item) => pickedOptions[item.originalQIdx] !== undefined
  ).length;
  const unansweredCount = renderedItems.length - completedQuestionTotal;
  const completionPct = renderedItems.length > 0
    ? Math.round((completedQuestionTotal / renderedItems.length) * 100)
    : 0;

  return (
    <div className="take-exam-shell">
      {alertVisible && (
        <div className="cheat-modal-overlay">
          <div className="cheat-modal-card">
            <div className="cheat-modal-icon">⚠️</div>
            <h2>CẢNH BÁO GIAN LẬN</h2>
            <p>Bạn vừa rời khỏi trang thi! Hệ thống đã ghi nhận hành động này.</p>
            <p className="cheat-count">Lần vi phạm: {tabSwitchCount}</p>
            <button
              className="cheat-confirm-btn"
              onClick={() => {
                setAlertVisible(false);
                persistDraftSnapshot(pickedOptions, secondsRemaining, renderedItems, tabSwitchCount);
              }}
            >
              Tôi đã hiểu và cam kết không tái phạm
            </button>
          </div>
        </div>
      )}

      {submitConfirmVisible && (
        <div className="cheat-modal-overlay">
          <div className="cheat-modal-card">
            <div className="cheat-modal-icon">📝</div>
            <h2>XÁC NHẬN NỘP BÀI</h2>
            <p>
              Bạn đã trả lời <strong>{completedQuestionTotal}/{renderedItems.length}</strong> câu hỏi
              {unansweredCount > 0 ? ` (còn ${unansweredCount} câu chưa trả lời)` : ''}.
            </p>
            <p style={{ fontSize: '13.5px', color: '#64748b' }}>
              Sau khi xác nhận nộp bài, bạn sẽ không thể chỉnh sửa đáp án.
            </p>
            <div style={{ display: 'flex', gap: '12px', marginTop: '18px' }}>
              <button
                type="button"
                className="cheat-confirm-btn"
                style={{ flex: 1, background: '#e2e8f0', color: '#1e293b' }}
                onClick={() => setSubmitConfirmVisible(false)}
              >
                Hủy (Tiếp tục làm)
              </button>
              <button
                type="button"
                className="cheat-confirm-btn"
                style={{ flex: 1, background: '#059669' }}
                onClick={submitAttempt}
                disabled={isSending}
              >
                Xác nhận nộp bài
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="take-exam-page">
        <div className="exam-main">
          <div className="exam-title-bar">
            <div className="exam-title-meta">
              <span className="exam-live-pill">Đang làm bài</span>
              <span className="exam-count-pill">{renderedItems.length} câu hỏi</span>
            </div>
            <h2>{assessmentDoc.title}</h2>
            <div className="exam-progress-wrap">
              <div className="exam-progress-text">
                <span>Tiến độ hoàn thành</span>
                <strong>{completedQuestionTotal}/{renderedItems.length} câu ({completionPct}%)</strong>
              </div>
              <div className="exam-progress-track">
                <div className="exam-progress-fill" style={{ width: `${completionPct}%` }} />
              </div>
            </div>
          </div>

          <div className="questions-container">
            {renderedItems.map((questionItem, viewIdx) => (
              <div key={viewIdx} id={`question-card-${viewIdx}`} className="question-card">
                <div className="question-card-header">
                  <span className="question-num-badge">Câu {viewIdx + 1}</span>
                  <span className={`question-status-tag ${pickedOptions[questionItem.originalQIdx] !== undefined ? 'done' : ''}`}>
                    {pickedOptions[questionItem.originalQIdx] !== undefined ? 'Đã chọn đáp án' : 'Chưa trả lời'}
                  </span>
                </div>

                <div className="question-text">
                  <FormulaText text={questionItem.questionText} />
                </div>

                <div className="options-list">
                  {questionItem.displayOptions.map((choiceObj, choiceViewIdx) => {
                    const isPicked = pickedOptions[questionItem.originalQIdx] === choiceObj.originalOIdx;
                    return (
                      <label key={choiceViewIdx} className={`option-item ${isPicked ? 'selected' : ''}`}>
                        <input
                          type="radio"
                          name={`q-${questionItem.originalQIdx}`}
                          onChange={() => {
                            const updated = { ...pickedOptions, [questionItem.originalQIdx]: choiceObj.originalOIdx };
                            setPickedOptions(updated);
                            persistDraftSnapshot(updated, secondsRemaining, renderedItems, tabSwitchCount);
                          }}
                          checked={isPicked}
                        />
                        <span className="option-letter">{String.fromCharCode(65 + choiceViewIdx)}</span>
                        <span className="option-text">
                          <FormulaText text={choiceObj.text} />
                        </span>
                        <span className="option-check" aria-hidden="true">
                          {isPicked ? '✓' : ''}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="exam-sidebar">
          {tabSwitchCount > 0 && (
            <div className="cheat-warning-banner">
              ⚠️ Vi phạm: {tabSwitchCount} lần
            </div>
          )}

          <div className="timer-box">
            <span className="timer-label">Thời gian còn lại</span>
            <div className={`time-display ${secondsRemaining < 60 ? 'warning' : ''}`}>
              {Math.floor(secondsRemaining / 60)}:{String(secondsRemaining % 60).padStart(2, '0')}
            </div>
            <div className="time-info">
              Tổng thời lượng: {assessmentDoc.durationMinutes || 45} phút
            </div>
          </div>

          <div className="question-nav">
            <div className="question-nav-header">
              <h3>Bảng câu hỏi</h3>
              <span>{completedQuestionTotal}/{renderedItems.length}</span>
            </div>
            <div className="nav-grid">
              {renderedItems.map((questionItem, viewIdx) => (
                <button
                  type="button"
                  key={viewIdx}
                  onClick={() => {
                    persistDraftSnapshot(pickedOptions, secondsRemaining, renderedItems, tabSwitchCount);
                    const cardEl = document.getElementById(`question-card-${viewIdx}`);
                    if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`nav-item ${pickedOptions[questionItem.originalQIdx] !== undefined ? 'answered' : ''}`}
                >
                  {viewIdx + 1}
                </button>
              ))}
            </div>
            <div className="nav-legend">
              <span><i className="legend-dot answered" /> Đã làm</span>
              <span><i className="legend-dot" /> Chưa làm</span>
            </div>
          </div>

          <button
            type="button"
            className="btn-submit-exam"
            onClick={() => setSubmitConfirmVisible(true)}
            disabled={isSending}
          >
            {isSending ? 'Đang nộp...' : 'Nộp bài'}
          </button>
        </aside>
      </div>
    </div>
  );
}

export default ExamSessionPage;
