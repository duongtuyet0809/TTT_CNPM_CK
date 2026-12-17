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

  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [alertVisible, setAlertVisible] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const draftStorageKey = `draft_exam_${id}`;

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
          setAssessmentDoc(matchedExam);

          const savedDraftRaw = localStorage.getItem(draftStorageKey);
          if (savedDraftRaw) {
            const parsedDraft = JSON.parse(savedDraftRaw);
            setPickedOptions(parsedDraft.answers);
            setSecondsRemaining(parsedDraft.timeLeft);
            setRenderedItems(parsedDraft.displayQuestions);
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
      const draftSnapshot = {
        answers: pickedOptions,
        timeLeft: secondsRemaining,
        displayQuestions: renderedItems,
        cheatWarnings: tabSwitchCount
      };
      localStorage.setItem(draftStorageKey, JSON.stringify(draftSnapshot));
    }
  }, [pickedOptions, secondsRemaining, renderedItems, tabSwitchCount, isLoading, isSending, draftStorageKey]);

  const submitAttempt = useCallback(async () => {
    setIsSending(true);

    const cachedRaw = localStorage.getItem('currentUser');
    if (!cachedRaw) {
      alert('Hết phiên làm việc, vui lòng đăng nhập lại');
      return;
    }
    const account = JSON.parse(cachedRaw);

    const submissionBody = {
      examId: id,
      studentId: account.id || account._id,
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
        alert(`Nộp bài thành công!\nĐiểm của bạn: ${responseData.score}\nSố lần cảnh báo gian lận: ${tabSwitchCount}`);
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
  if (!assessmentDoc) return <div className="take-exam-error">Không tìm thấy đề thi</div>;

  const completedQuestionTotal = renderedItems.filter(
    (item) => pickedOptions[item.originalQIdx] !== undefined
  ).length;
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
                localStorage.setItem(
                  draftStorageKey,
                  JSON.stringify({
                    answers: pickedOptions,
                    timeLeft: secondsRemaining,
                    displayQuestions: renderedItems,
                    cheatWarnings: tabSwitchCount
                  })
                );
              }}
            >
              Tôi đã hiểu và cam kết không tái phạm
            </button>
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
                          onChange={() => setPickedOptions({ ...pickedOptions, [questionItem.originalQIdx]: choiceObj.originalOIdx })}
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

          <button className="btn-submit-exam" onClick={submitAttempt} disabled={isSending}>
            {isSending ? 'Đang nộp...' : 'Nộp bài'}
          </button>
        </aside>
      </div>
    </div>
  );
}

export default ExamSessionPage;
