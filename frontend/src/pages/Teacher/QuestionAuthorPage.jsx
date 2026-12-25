import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import FormulaText from '../../components/FormulaText';
import './QuestionAuthorPage.css';

const DIFFICULTY_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };

const EMPTY_DRAFT = {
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
};

function QuestionAuthorPage() {
  const routerNavigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSourceParam = searchParams.get('source') === 'import' ? 'import' : 'all';
  const initialBatchParam = searchParams.get('batchId') || 'All';
  const initialEditParam = searchParams.get('id') || '';

  const [questionDraft, setQuestionDraft] = useState(EMPTY_DRAFT);
  const [editingQuestionId, setEditingQuestionId] = useState(initialEditParam);
  const [statusNotice, setStatusNotice] = useState({ text: '', type: '' });
  const [syncWarning, setSyncWarning] = useState('');

  const [questionPool, setQuestionPool] = useState([]);
  const [isLoadingPool, setIsLoadingPool] = useState(true);
  const [sourceTab, setSourceTab] = useState(initialSourceParam);
  const [batchFilter, setBatchFilter] = useState(initialBatchParam);
  const [topicFilter, setTopicFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [keywordFilter, setKeywordFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  const loadDraftFromQuestion = useCallback((questionItem) => {
    setEditingQuestionId(questionItem._id);
    setQuestionDraft({
      subject: questionItem.subject || 'Toán',
      grade: String(questionItem.grade || '12'),
      topic: questionItem.topic || '',
      difficulty: questionItem.difficulty || 'medium',
      content: questionItem.content || '',
      optionA: questionItem.options?.[0]?.text || '',
      optionB: questionItem.options?.[1]?.text || '',
      optionC: questionItem.options?.[2]?.text || '',
      optionD: questionItem.options?.[3]?.text || '',
      correctAnswer: questionItem.correctAnswer || 'A',
      explanation: questionItem.explanation || ''
    });
    setStatusNotice({ text: '', type: '' });
    setSyncWarning('');
  }, []);

  useEffect(() => {
    let activeMount = true;
    fetch('/api/questions')
      .then((res) => res.json())
      .then((payload) => {
        if (!activeMount) return;
        const list = Array.isArray(payload) ? payload : [];
        setQuestionPool(list);
        if (initialEditParam) {
          const matched = list.find((item) => item._id === initialEditParam);
          if (matched) loadDraftFromQuestion(matched);
        }
      })
      .catch((err) => {
        console.error('Lỗi tải ngân hàng câu hỏi:', err);
        if (activeMount) setQuestionPool([]);
      })
      .finally(() => {
        if (activeMount) setIsLoadingPool(false);
      });
    return () => {
      activeMount = false;
    };
  }, [initialEditParam, loadDraftFromQuestion]);

  const importedQuestions = useMemo(
    () => questionPool.filter((q) => q.source === 'import'),
    [questionPool]
  );

  const manualQuestions = useMemo(
    () => questionPool.filter((q) => q.source !== 'import'),
    [questionPool]
  );

  const importBatches = useMemo(() => {
    const batchMap = new Map();
    importedQuestions.forEach((q) => {
      const key = q.batchId || 'UNGROUPED';
      const existing = batchMap.get(key);
      const timeVal = q.importedAt || q.createdAt;
      if (!existing) {
        batchMap.set(key, { batchId: key, count: 1, importedAt: timeVal });
      } else {
        existing.count += 1;
      }
    });
    return Array.from(batchMap.values()).sort(
      (a, b) => new Date(b.importedAt || 0).getTime() - new Date(a.importedAt || 0).getTime()
    );
  }, [importedQuestions]);

  const availableTopics = useMemo(() => {
    const set = new Set(questionPool.map((q) => (q.topic || '').trim()).filter(Boolean));
    return Array.from(set);
  }, [questionPool]);

  const filteredQuestions = useMemo(() => {
    const keyword = keywordFilter.trim().toLowerCase();
    return questionPool.filter((item) => {
      if (sourceTab === 'import' && item.source !== 'import') return false;
      if (sourceTab === 'manual' && item.source === 'import') return false;
      if (sourceTab === 'import' && batchFilter !== 'All') {
        const itemBatch = item.batchId || 'UNGROUPED';
        if (itemBatch !== batchFilter) return false;
      }
      if (subjectFilter !== 'All' && item.subject !== subjectFilter) return false;
      if (topicFilter !== 'All' && (item.topic || '').trim() !== topicFilter) return false;
      if (difficultyFilter !== 'All' && item.difficulty !== difficultyFilter) return false;
      if (keyword) {
        const matchContent = (item.content || '').toLowerCase().includes(keyword);
        const matchTopic = (item.topic || '').toLowerCase().includes(keyword);
        const matchSubject = (item.subject || '').toLowerCase().includes(keyword);
        if (!matchContent && !matchTopic && !matchSubject) return false;
      }
      return true;
    });
  }, [questionPool, sourceTab, batchFilter, subjectFilter, topicFilter, difficultyFilter, keywordFilter]);

  const allFilteredSelected =
    filteredQuestions.length > 0 && filteredQuestions.every((q) => selectedIds.includes(q._id));

  const updateDraftField = (event) => {
    setQuestionDraft({
      ...questionDraft,
      [event.target.id]: event.target.value
    });
  };

  const resetToCreateMode = () => {
    setEditingQuestionId('');
    setQuestionDraft(EMPTY_DRAFT);
    setStatusNotice({ text: '', type: '' });
    setSyncWarning('');
    if (searchParams.has('id')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('id');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleSelectEditRow = (questionItem) => {
    loadDraftFromQuestion(questionItem);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

    const cachedRaw = localStorage.getItem('currentUser');
    const account = cachedRaw ? JSON.parse(cachedRaw) : null;

    if (!account) {
      setStatusNotice({ text: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại!', type: 'error' });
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
      explanation: questionDraft.explanation.trim(),
      author: account.id || account._id
    };

    try {
      const authToken = localStorage.getItem('token');
      const reqHeaders = { 'Content-Type': 'application/json' };
      if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;

      const isEdit = Boolean(editingQuestionId);
      const res = isEdit
        ? await fetch(`/api/questions/${editingQuestionId}`, {
            method: 'PUT',
            headers: reqHeaders,
            body: JSON.stringify(requestBody)
          })
        : await fetch('/api/questions', {
            method: 'POST',
            headers: reqHeaders,
            body: JSON.stringify(requestBody)
          });

      const responseData = await res.json();

      if (res.ok) {
        if (isEdit) {
          const updatedItem = responseData.question || responseData;
          setQuestionPool((prev) =>
            prev.map((item) => (item._id === editingQuestionId ? updatedItem : item))
          );
          setStatusNotice({ text: responseData.message || 'Cập nhật câu hỏi thành công!', type: 'success' });
          if (responseData.warning) {
            setSyncWarning(responseData.warning);
          }
        } else {
          setQuestionPool((prev) => [responseData, ...prev]);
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
        }
      } else {
        setStatusNotice({ text: responseData.message || 'Lỗi khi lưu câu hỏi.', type: 'error' });
      }
    } catch {
      setStatusNotice({ text: 'Không thể kết nối đến Server.', type: 'error' });
    }
  };

  const handleDeleteSingle = async (questionId) => {
    if (!window.confirm('Bạn có chắc muốn xóa câu hỏi này khỏi ngân hàng không?')) return;
    try {
      const authToken = localStorage.getItem('token');
      const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
      const res = await fetch(`/api/questions/${questionId}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Xóa thất bại');
      setQuestionPool((prev) => prev.filter((item) => item._id !== questionId));
      setSelectedIds((prev) => prev.filter((idVal) => idVal !== questionId));
      if (editingQuestionId === questionId) resetToCreateMode();
    } catch {
      alert('Không thể xóa câu hỏi');
    }
  };

  const handleBulkDeleteSelected = async () => {
    if (selectedIds.length === 0) {
      alert('Vui lòng tick chọn ít nhất 1 câu hỏi để xóa.');
      return;
    }
    if (!window.confirm(`Bạn có chắc muốn xóa ${selectedIds.length} câu hỏi đã chọn không?`)) return;
    try {
      const authToken = localStorage.getItem('token');
      const res = await fetch('/api/questions/bulk-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
        },
        body: JSON.stringify({ questionIds: selectedIds })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Xóa hàng loạt thất bại');
      setQuestionPool((prev) => prev.filter((item) => !selectedIds.includes(item._id)));
      setSelectedIds([]);
      alert(data.message || 'Đã xóa thành công!');
    } catch (err) {
      alert(err.message || 'Không thể xóa hàng loạt câu hỏi');
    }
  };

  const handleDeleteCurrentBatch = async () => {
    if (batchFilter === 'All' || batchFilter === 'UNGROUPED') return;
    if (!window.confirm(`Bạn có chắc muốn xóa toàn bộ đợt import "${batchFilter}" không?`)) return;
    try {
      const authToken = localStorage.getItem('token');
      const res = await fetch('/api/questions/bulk-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
        },
        body: JSON.stringify({ batchId: batchFilter })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Xóa đợt import thất bại');
      setQuestionPool((prev) => prev.filter((item) => item.batchId !== batchFilter));
      setBatchFilter('All');
      setSelectedIds([]);
      alert(data.message || 'Đã xóa toàn bộ đợt import!');
    } catch (err) {
      alert(err.message || 'Không thể xóa đợt import');
    }
  };

  const handleToggleSelectAll = () => {
    const visibleIds = filteredQuestions.map((q) => q._id);
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((idVal) => !visibleIds.includes(idVal)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleSendSelectedToExamBuilder = () => {
    if (selectedIds.length === 0) {
      alert('Vui lòng tick chọn ít nhất 1 câu hỏi để gắn vào đề thi.');
      return;
    }
    routerNavigate('/teacher/organize/bank', {
      state: {
        preselectedQuestionIds: selectedIds,
        initialSourceFilter: sourceTab === 'import' ? 'import' : 'all',
        initialBatchId: sourceTab === 'import' ? batchFilter : 'All'
      }
    });
  };

  return (
    <div className="teacher-bg">
      <TeacherSidebarShell />
      <div className="create-question-container" style={{ maxWidth: '1160px' }}>
        <div className="question-form-card">
          <div className="form-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h2>{editingQuestionId ? 'Sửa Câu Hỏi Trong Ngân Hàng' : 'Tạo Câu Hỏi Mới'}</h2>
              <p>Nhập hoặc chỉnh sửa chi tiết câu hỏi, công thức LaTeX và 4 đáp án bên dưới</p>
            </div>
            {editingQuestionId && (
              <button
                type="button"
                onClick={resetToCreateMode}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#334155',
                  fontWeight: 600
                }}
              >
                + Quay về tạo mới
              </button>
            )}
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
                  <option value="Ngữ văn">Ngữ văn</option>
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
              <input
                type="text"
                id="topic"
                placeholder="Ví dụ: Đạo hàm, Tích phân, Hữu cơ..."
                value={questionDraft.topic}
                onChange={updateDraftField}
              />
            </div>

            <div className="form-group">
              <label>Nội dung câu hỏi (hỗ trợ LaTeX)</label>
              <textarea
                id="content"
                rows="3"
                placeholder="Ví dụ: Tính đạo hàm của hàm số $y = x^2 + 3x$"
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
                <input type="text" id="optionA" value={questionDraft.optionA} onChange={updateDraftField} placeholder="Nhập đáp án A..." />
              </div>
              <div className="form-group">
                <label>Đáp án B</label>
                <input type="text" id="optionB" value={questionDraft.optionB} onChange={updateDraftField} placeholder="Nhập đáp án B..." />
              </div>
              <div className="form-group">
                <label>Đáp án C</label>
                <input type="text" id="optionC" value={questionDraft.optionC} onChange={updateDraftField} placeholder="Nhập đáp án C..." />
              </div>
              <div className="form-group">
                <label>Đáp án D</label>
                <input type="text" id="optionD" value={questionDraft.optionD} onChange={updateDraftField} placeholder="Nhập đáp án D..." />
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

            <button type="submit" className="btn-save-question">
              {editingQuestionId ? 'Cập nhật câu hỏi' : 'Lưu câu hỏi vào ngân hàng'}
            </button>
          </form>
        </div>

        {/* NGÂN HÀNG CÂU HỎI CỦA GIÁO VIÊN */}
        <div className="question-form-card" style={{ marginTop: '24px' }}>
          <div className="form-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2>Ngân Hàng Câu Hỏi Của Giáo Viên</h2>
              <p>Chọn tab &quot;Câu hỏi đã import&quot; để lọc nhanh các đợt import CSV/Excel hoặc bấm &quot;Sửa&quot; trực tiếp trên từng câu</p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  setSourceTab('all');
                  setBatchFilter('All');
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: sourceTab === 'all' ? '#4f46e5' : '#fff',
                  color: sourceTab === 'all' ? '#fff' : '#334155',
                  fontWeight: 700,
                  fontSize: '13.5px'
                }}
              >
                Tất cả ({questionPool.length})
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('import')}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #a7f3d0',
                  background: sourceTab === 'import' ? '#059669' : '#ecfdf5',
                  color: sourceTab === 'import' ? '#fff' : '#065f46',
                  fontWeight: 700,
                  fontSize: '13.5px'
                }}
              >
                Câu hỏi đã import ({importedQuestions.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceTab('manual');
                  setBatchFilter('All');
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: sourceTab === 'manual' ? '#334155' : '#fff',
                  color: sourceTab === 'manual' ? '#fff' : '#334155',
                  fontWeight: 700,
                  fontSize: '13.5px'
                }}
              >
                Tạo thủ công ({manualQuestions.length})
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
            <input
              type="text"
              placeholder="Tìm từ khóa nội dung, chủ đề..."
              value={keywordFilter}
              onChange={(e) => setKeywordFilter(e.target.value)}
              style={{ flex: '1 1 220px', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
            {sourceTab === 'import' && (
              <select
                value={batchFilter}
                onChange={(e) => setBatchFilter(e.target.value)}
                style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #a7f3d0', background: '#f0fdf4' }}
              >
                <option value="All">Tất cả đợt import ({importBatches.length})</option>
                {importBatches.map((batch) => (
                  <option key={batch.batchId} value={batch.batchId}>
                    {batch.batchId} — {batch.count} câu ({batch.importedAt ? new Date(batch.importedAt).toLocaleString('vi-VN') : 'N/A'})
                  </option>
                ))}
              </select>
            )}
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            >
              <option value="All">Tất cả môn</option>
              <option value="Toán">Toán</option>
              <option value="Vật Lý">Vật Lý</option>
              <option value="Hóa Học">Hóa Học</option>
              <option value="Tiếng Anh">Tiếng Anh</option>
              <option value="Ngữ văn">Ngữ văn</option>
              <option value="Sinh Học">Sinh Học</option>
            </select>
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            >
              <option value="All">Tất cả chủ đề</option>
              {availableTopics.map((tp) => (
                <option key={tp} value={tp}>{tp}</option>
              ))}
            </select>
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            >
              <option value="All">Tất cả độ khó</option>
              <option value="easy">Dễ</option>
              <option value="medium">Trung bình</option>
              <option value="hard">Khó</option>
            </select>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 12px',
              background: '#f8fafc',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              marginBottom: '12px'
            }}
          >
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={handleToggleSelectAll}
                disabled={filteredQuestions.length === 0}
              />
              Chọn tất cả ({filteredQuestions.length}) — Đang tick: {selectedIds.length}
            </label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleSendSelectedToExamBuilder}
                disabled={selectedIds.length === 0}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#4f46e5',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '13px',
                  opacity: selectedIds.length === 0 ? 0.5 : 1
                }}
              >
                Thêm vào đề thi ({selectedIds.length})
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteSelected}
                disabled={selectedIds.length === 0}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1px solid #fecaca',
                  background: '#fef2f2',
                  color: '#dc2626',
                  fontWeight: 600,
                  fontSize: '13px',
                  opacity: selectedIds.length === 0 ? 0.5 : 1
                }}
              >
                Xóa câu đã chọn
              </button>
              {sourceTab === 'import' && batchFilter !== 'All' && batchFilter !== 'UNGROUPED' && (
                <button
                  type="button"
                  onClick={handleDeleteCurrentBatch}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#dc2626',
                    color: '#fff',
                    fontWeight: 600,
                    fontSize: '13px'
                  }}
                >
                  Xóa đợt import này
                </button>
              )}
            </div>
          </div>

          {isLoadingPool ? (
            <p style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>Đang tải ngân hàng câu hỏi...</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                    <th style={{ padding: '10px 8px', width: '40px' }}>Chọn</th>
                    <th style={{ padding: '10px 8px', width: '48px' }}>STT</th>
                    <th style={{ padding: '10px 8px' }}>Nội dung câu hỏi (LaTeX)</th>
                    <th style={{ padding: '10px 8px' }}>Môn / Khối / Chủ đề</th>
                    <th style={{ padding: '10px 8px' }}>Độ khó</th>
                    <th style={{ padding: '10px 8px' }}>Đáp án</th>
                    <th style={{ padding: '10px 8px' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuestions.map((q, idx) => {
                    const isChecked = selectedIds.includes(q._id);
                    const isCurrentlyEditing = editingQuestionId === q._id;
                    return (
                      <tr
                        key={q._id}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          background: isCurrentlyEditing ? '#fef3c7' : isChecked ? '#eef2ff' : '#fff'
                        }}
                      >
                        <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() =>
                              setSelectedIds((prev) =>
                                prev.includes(q._id) ? prev.filter((idVal) => idVal !== q._id) : [...prev, q._id]
                              )
                            }
                          />
                        </td>
                        <td style={{ padding: '10px 8px' }}>{idx + 1}</td>
                        <td style={{ padding: '10px 8px', maxWidth: '340px' }}>
                          <div style={{ marginBottom: '4px' }}>
                            <FormulaText text={q.content} />
                          </div>
                          <span
                            style={{
                              display: 'inline-block',
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              background: q.source === 'import' ? '#d1fae5' : '#f1f5f9',
                              color: q.source === 'import' ? '#065f46' : '#475569'
                            }}
                          >
                            {q.source === 'import' ? `Đã import${q.batchId ? ` • ${q.batchId}` : ''}` : 'Thủ công'}
                          </span>
                        </td>
                        <td style={{ padding: '10px 8px' }}>
                          <strong>{q.subject}</strong> — K{q.grade}
                          {q.topic && <div style={{ fontSize: '12px', color: '#64748b' }}>Chủ đề: {q.topic}</div>}
                        </td>
                        <td style={{ padding: '10px 8px' }}>{DIFFICULTY_LABELS[q.difficulty] || q.difficulty}</td>
                        <td style={{ padding: '10px 8px', fontWeight: 700, color: '#059669' }}>{q.correctAnswer}</td>
                        <td style={{ padding: '10px 8px' }}>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => handleSelectEditRow(q)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: '6px',
                                border: '1px solid #c7d2fe',
                                background: '#eef2ff',
                                color: '#4338ca',
                                fontWeight: 600,
                                fontSize: '12.5px'
                              }}
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSingle(q._id)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: '6px',
                                border: '1px solid #fecaca',
                                background: '#fef2f2',
                                color: '#dc2626',
                                fontWeight: 600,
                                fontSize: '12.5px'
                              }}
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredQuestions.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '28px', color: '#64748b' }}>
                        {sourceTab === 'import'
                          ? 'Chưa có câu hỏi đã import nào phù hợp bộ lọc.'
                          : 'Không tìm thấy câu hỏi nào phù hợp.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default QuestionAuthorPage;
