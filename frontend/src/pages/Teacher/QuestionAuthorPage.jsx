import React, { useState } from 'react';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import FormulaText from '../../components/FormulaText';
import './QuestionAuthorPage.css';

function QuestionAuthorPage() {
  const [questionDraft, setQuestionDraft] = useState({
    subject: 'Toán',
    grade: '12',
    difficulty: 'medium',
    content: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: 'A',
    explanation: ''
  });
  const [statusNotice, setStatusNotice] = useState({ text: '', type: '' });

  const updateDraftField = (event) => {
    setQuestionDraft({
      ...questionDraft,
      [event.target.id]: event.target.value
    });
  };

  const submitQuestionDraft = async (event) => {
    event.preventDefault();
    setStatusNotice({ text: '', type: '' });

    const cachedRaw = localStorage.getItem('currentUser');
    const account = cachedRaw ? JSON.parse(cachedRaw) : null;

    if (!account) {
      setStatusNotice({ text: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại!', type: 'error' });
      return;
    }

    const requestBody = {
      subject: questionDraft.subject,
      grade: questionDraft.grade,
      difficulty: questionDraft.difficulty,
      content: questionDraft.content,
      options: [
        { key: 'A', text: questionDraft.optionA },
        { key: 'B', text: questionDraft.optionB },
        { key: 'C', text: questionDraft.optionC },
        { key: 'D', text: questionDraft.optionD }
      ],
      correctAnswer: questionDraft.correctAnswer,
      explanation: questionDraft.explanation,
      author: account.id
    };

    try {
      const authToken = localStorage.getItem('token');
      const reqHeaders = { 'Content-Type': 'application/json' };
      if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: reqHeaders,
        body: JSON.stringify(requestBody)
      });

      if (res.ok) {
        setStatusNotice({ text: 'Thêm câu hỏi thành công!', type: 'success' });
        setQuestionDraft({
          ...questionDraft,
          content: '',
          optionA: '',
          optionB: '',
          optionC: '',
          optionD: '',
          explanation: ''
        });
      } else {
        const errPayload = await res.json();
        setStatusNotice({ text: errPayload.message || 'Lỗi khi lưu câu hỏi.', type: 'error' });
      }
    } catch {
      setStatusNotice({ text: 'Không thể kết nối đến Server.', type: 'error' });
    }
  };

  return (
    <div className="teacher-bg">
      <TeacherSidebarShell />
      <div className="create-question-container">
        <div className="question-form-card">
          <div className="form-header">
            <h2>Tạo Câu Hỏi Mới</h2>
            <p>Nhập chi tiết câu hỏi và đáp án bên dưới</p>
          </div>

          <form onSubmit={submitQuestionDraft}>
            <div className="form-row">
              <div className="form-group">
                <label>Môn học</label>
                <select id="subject" value={questionDraft.subject} onChange={updateDraftField}>
                  <option value="Toán">Toán</option>
                  <option value="Vật Lý">Vật Lý</option>
                  <option value="Hóa Học">Hóa Học</option>
                  <option value="Tiếng Anh">Tiếng Anh</option>
                  <option value="Sinh Học">Sinh Học</option>
                </select>
              </div>
              <div className="form-group">
                <label>Khối lớp</label>
                <select id="grade" value={questionDraft.grade} onChange={updateDraftField}>
                  <option value="10">Lớp 10</option>
                  <option value="11">Lớp 11</option>
                  <option value="12">Lớp 12</option>
                </select>
              </div>
              <div className="form-group">
                <label>Độ khó</label>
                <select id="difficulty" value={questionDraft.difficulty} onChange={updateDraftField}>
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Nội dung câu hỏi</label>
              <textarea
                id="content"
                rows="3"
                placeholder="Ví dụ: Công thức tính diện tích hình tròn là gì?"
                required
                value={questionDraft.content}
                onChange={updateDraftField}
              ></textarea>
              {questionDraft.content && (
                <div style={{ marginTop: '8px', padding: '8px 12px', background: '#f8fafc', borderRadius: '6px', fontSize: '14px', border: '1px solid #e2e8f0' }}>
                  <span style={{ color: '#64748b', fontWeight: 'bold' }}>Xem trước LaTeX: </span>
                  <FormulaText text={questionDraft.content} />
                </div>
              )}
            </div>

            <div className="options-grid">
              <div className="form-group">
                <label>Đáp án A</label>
                <input type="text" id="optionA" required value={questionDraft.optionA} onChange={updateDraftField} placeholder="Nhập đáp án A..." />
              </div>
              <div className="form-group">
                <label>Đáp án B</label>
                <input type="text" id="optionB" required value={questionDraft.optionB} onChange={updateDraftField} placeholder="Nhập đáp án B..." />
              </div>
              <div className="form-group">
                <label>Đáp án C</label>
                <input type="text" id="optionC" required value={questionDraft.optionC} onChange={updateDraftField} placeholder="Nhập đáp án C..." />
              </div>
              <div className="form-group">
                <label>Đáp án D</label>
                <input type="text" id="optionD" required value={questionDraft.optionD} onChange={updateDraftField} placeholder="Nhập đáp án D..." />
              </div>
            </div>

            <div className="form-group">
              <label style={{ color: '#ff6600', fontWeight: 'bold' }}>Đáp án đúng</label>
              <select id="correctAnswer" value={questionDraft.correctAnswer} onChange={updateDraftField} style={{ borderColor: '#ff6600' }}>
                <option value="A">Đáp án A</option>
                <option value="B">Đáp án B</option>
                <option value="C">Đáp án C</option>
                <option value="D">Đáp án D</option>
              </select>
            </div>

            <div className="form-group">
              <label>Giải thích (Hint)</label>
              <textarea
                id="explanation"
                rows="2"
                placeholder="Giải thích tại sao đáp án đó đúng (hiện khi học sinh làm sai)..."
                value={questionDraft.explanation}
                onChange={updateDraftField}
              ></textarea>
            </div>

            {statusNotice.text && (
              <div className={`msg-box ${statusNotice.type}`}>{statusNotice.text}</div>
            )}

            <button type="submit" className="btn-save-question">Lưu câu hỏi vào ngân hàng</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default QuestionAuthorPage;
