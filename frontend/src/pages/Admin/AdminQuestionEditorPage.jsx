import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import FormulaText from '../../components/FormulaText';
import '../Teacher/QuestionAuthorPage.css';

function AdminQuestionEditorPage() {
  const [searchParams] = useSearchParams();
  const editingQuestionId = searchParams.get('id');

  const [questionDraft, setQuestionDraft] = useState({
    subject: 'Toán',
    grade: '12',
    topic: '',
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
  const [syncWarning, setSyncWarning] = useState('');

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
              topic: matchedItem.topic || '',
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
    setSyncWarning('');

    const trimmedContent = questionDraft.content.trim();
    const trimmedOptions = [
      questionDraft.optionA.trim(),
      questionDraft.optionB.trim(),
      questionDraft.optionC.trim(),
      questionDraft.optionD.trim()
    ];

    if (!trimmedContent) {
      setStatusNotice({ text: 'Vui lòng nhập nội dung câu hỏi.', type: 'error' });
      return;
    }

    if (trimmedOptions.some((opt) => !opt)) {
      setStatusNotice({ text: 'Vui lòng nhập đầy đủ cả 4 phương án A, B, C, D.', type: 'error' });
      return;
    }

    if (!['A', 'B', 'C', 'D'].includes(questionDraft.correctAnswer)) {
      setStatusNotice({ text: 'Vui lòng chọn đáp án đúng hợp lệ (A, B, C hoặc D).', type: 'error' });
      return;
    }

    const requestBody = {
      subject: questionDraft.subject,
      grade: questionDraft.grade,
      topic: questionDraft.topic.trim(),
      difficulty: questionDraft.difficulty,
      content: trimmedContent,
      options: [
        { key: 'A', text: trimmedOptions[0] },
        { key: 'B', text: trimmedOptions[1] },
        { key: 'C', text: trimmedOptions[2] },
        { key: 'D', text: trimmedOptions[3] }
      ],
      correctAnswer: questionDraft.correctAnswer,
      explanation: questionDraft.explanation.trim()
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

      setStatusNotice({
        text: editingQuestionId ? (responseData.message || 'Cập nhật thành công') : 'Thêm câu hỏi thành công!',
        type: 'success'
      });

      if (editingQuestionId && responseData.warning) {
        setSyncWarning(responseData.warning);
      }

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
            <p>Nhập chi tiết câu hỏi, công thức LaTeX và đáp án bên dưới</p>
          </div>

          <form onSubmit={submitQuestionDraft} noValidate>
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
              <label>Chủ đề (Topic)</label>
              <input type="text" id="topic" value={questionDraft.topic} onChange={updateDraftField} placeholder="Nhập chủ đề..." />
            </div>

            <div className="form-group">
              <label>Nội dung câu hỏi (hỗ trợ LaTeX)</label>
              <textarea id="content" rows="3" value={questionDraft.content} onChange={updateDraftField}></textarea>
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
                <input type="text" id="optionA" value={questionDraft.optionA} onChange={updateDraftField} />
              </div>
              <div className="form-group">
                <label>Đáp án B</label>
                <input type="text" id="optionB" value={questionDraft.optionB} onChange={updateDraftField} />
              </div>
              <div className="form-group">
                <label>Đáp án C</label>
                <input type="text" id="optionC" value={questionDraft.optionC} onChange={updateDraftField} />
              </div>
              <div className="form-group">
                <label>Đáp án D</label>
                <input type="text" id="optionD" value={questionDraft.optionD} onChange={updateDraftField} />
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

            {syncWarning && (
              <div
                style={{
                  marginTop: '10px',
                  marginBottom: '12px',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  background: '#fffbeb',
                  color: '#92400e',
                  border: '1px solid #fcd34d',
                  fontSize: '14px',
                  fontWeight: 500
                }}
              >
                ⚠️ {syncWarning}
              </div>
            )}

            <button type="submit" className="btn-save-question">{editingQuestionId ? 'Cập nhật' : 'Lưu câu hỏi vào ngân hàng'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AdminQuestionEditorPage;
