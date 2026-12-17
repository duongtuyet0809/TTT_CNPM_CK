import React, { useState, useEffect } from 'react';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import '../Teacher/QuestionAuthorPage.css';

function AdminQuestionEditorPage() {
  const urlSearch = new URLSearchParams(window.location.search);
  const editingQuestionId = urlSearch.get('id');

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

  useEffect(() => {
    if (editingQuestionId) {
      fetch('/api/questions')
        .then((res) => res.json())
        .then((questionList) => {
          const matchedItem = questionList.find((item) => item._id === editingQuestionId);
          if (matchedItem) {
            setQuestionDraft({
              subject: matchedItem.subject,
              grade: matchedItem.grade,
              difficulty: matchedItem.difficulty,
              content: matchedItem.content,
              optionA: matchedItem.options?.[0]?.text || '',
              optionB: matchedItem.options?.[1]?.text || '',
              optionC: matchedItem.options?.[2]?.text || '',
              optionD: matchedItem.options?.[3]?.text || '',
              correctAnswer: matchedItem.correctAnswer || 'A',
              explanation: matchedItem.explanation || ''
            });
          }
        })
        .catch((err) => console.error(err));
    }
  }, [editingQuestionId]);

  const updateDraftField = (event) => {
    setQuestionDraft({ ...questionDraft, [event.target.id]: event.target.value });
  };

  const submitQuestionDraft = async (event) => {
    event.preventDefault();
    setStatusNotice({ text: '', type: '' });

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
      explanation: questionDraft.explanation
    };

    try {
      const authToken = localStorage.getItem('token');
      const reqHeaders = { 'Content-Type': 'application/json' };
      if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;

      const res = editingQuestionId
        ? await fetch(`/api/questions/${editingQuestionId}`, { method: 'PUT', headers: reqHeaders, body: JSON.stringify(requestBody) })
        : await fetch('/api/questions', { method: 'POST', headers: reqHeaders, body: JSON.stringify(requestBody) });

      const responseData = await res.json();
      if (!res.ok) throw new Error(responseData.message || 'Lỗi');

      setStatusNotice({ text: editingQuestionId ? 'Cập nhật thành công' : 'Thêm câu hỏi thành công!', type: 'success' });
      if (!editingQuestionId) {
        setQuestionDraft({ ...questionDraft, content: '', optionA: '', optionB: '', optionC: '', optionD: '', explanation: '' });
      }
    } catch (err) {
      console.error(err);
      setStatusNotice({ text: err.message || 'Lỗi khi lưu câu hỏi', type: 'error' });
    }
  };

  return (
    <div className="admin-bg">
      <AdminSidebarShell />
      <div className="create-question-container">
        <div className="question-form-card">
          <div className="form-header">
            <h2>{editingQuestionId ? 'Sửa câu hỏi' : 'Tạo Câu Hỏi Mới'}</h2>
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
              <textarea id="content" rows="3" required value={questionDraft.content} onChange={updateDraftField}></textarea>
            </div>

            <div className="options-grid">
              <div className="form-group">
                <label>Đáp án A</label>
                <input type="text" id="optionA" required value={questionDraft.optionA} onChange={updateDraftField} />
              </div>
              <div className="form-group">
                <label>Đáp án B</label>
                <input type="text" id="optionB" required value={questionDraft.optionB} onChange={updateDraftField} />
              </div>
              <div className="form-group">
                <label>Đáp án C</label>
                <input type="text" id="optionC" required value={questionDraft.optionC} onChange={updateDraftField} />
              </div>
              <div className="form-group">
                <label>Đáp án D</label>
                <input type="text" id="optionD" required value={questionDraft.optionD} onChange={updateDraftField} />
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
              <textarea id="explanation" rows="2" value={questionDraft.explanation} onChange={updateDraftField}></textarea>
            </div>

            {statusNotice.text && (
              <div className={`msg-box ${statusNotice.type}`}>{statusNotice.text}</div>
            )}

            <button type="submit" className="btn-save-question">{editingQuestionId ? 'Cập nhật' : 'Lưu câu hỏi vào ngân hàng'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AdminQuestionEditorPage;
