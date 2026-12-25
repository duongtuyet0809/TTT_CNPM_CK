import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import FormulaText from '../../components/FormulaText';
import './ExamBuilderPage.css';

function ExamBuilderPage() {
  const routerNavigate = useNavigate();
  const currentLocation = useLocation();
  const preselectedFromImport = Array.isArray(currentLocation.state?.preselectedQuestionIds)
    ? currentLocation.state.preselectedQuestionIds
    : [];

  const [questionPool, setQuestionPool] = useState([]);
  const [classroomList, setClassroomList] = useState([]);
  const [existingExams, setExistingExams] = useState([]);
  const [checkedIds, setCheckedIds] = useState(() => [...preselectedFromImport]);
  const [chosenQuestionIds, setChosenQuestionIds] = useState(() => [...preselectedFromImport]);
  const [isLoading, setIsLoading] = useState(true);

  const [subjectFilter, setSubjectFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [topicFilter, setTopicFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [keywordFilter, setKeywordFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState(
    currentLocation.state?.initialSourceFilter === 'import' ? 'import' : 'all'
  );
  const [batchFilter, setBatchFilter] = useState(currentLocation.state?.initialBatchId || 'All');
  const [randomCountInput, setRandomCountInput] = useState('');
  const [builderNotice, setBuilderNotice] = useState({ text: '', type: '' });

  const [quickEditModal, setQuickEditModal] = useState(null);
  const [quickEditError, setQuickEditError] = useState('');

  const [importedBundleMeta, setImportedBundleMeta] = useState(() => {
    try {
      const cachedImport = localStorage.getItem('importedQuestions');
      if (cachedImport) {
        const parsedImport = JSON.parse(cachedImport);
        if (Array.isArray(parsedImport) && parsedImport.length) {
          return JSON.parse(localStorage.getItem('importedMeta') || 'null');
        }
      }
    } catch (err) {
      console.error('Imported questions malformed', err);
    }
    return null;
  });

  const [examConfig, setExamConfig] = useState(() => ({
    title: '',
    description: '',
    subject: importedBundleMeta?.subject || '',
    grade: importedBundleMeta?.grade || '',
    classId: '',
    durationMinutes: '45',
    passMark: 5,
    startTime: '',
    endTime: '',
    randomizeQuestions: false,
    showAnswersAfterExam: false
  }));

  const loadQuestionPool = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:5001/api/questions');
      const payload = await res.json();
      setQuestionPool(Array.isArray(payload) ? payload : []);
      setIsLoading(false);
    } catch (err) {
      console.error(err);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let activeMount = true;
    const authToken = localStorage.getItem('token');

    fetch('http://localhost:5001/api/questions')
      .then((res) => res.json())
      .then((payload) => {
        if (activeMount) {
          setQuestionPool(Array.isArray(payload) ? payload : []);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error(err);
        if (activeMount) setIsLoading(false);
      });

    fetch('http://localhost:5001/api/classes', {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(async (res) => (res.ok ? res.json() : []))
      .then((payload) => {
        if (activeMount) setClassroomList(Array.isArray(payload) ? payload : []);
      })
      .catch((err) => console.error('Lỗi lấy danh sách lớp:', err));

    fetch('http://localhost:5001/api/exams')
      .then((res) => res.json())
      .then((payload) => {
        if (activeMount) setExistingExams(Array.isArray(payload) ? payload : []);
      })
      .catch((err) => console.error('Lỗi lấy danh sách đề thi:', err));

    return () => {
      activeMount = false;
    };
  }, []);

  const effectiveSubjectFilter = examConfig.subject || subjectFilter;
  const effectiveGradeFilter = examConfig.grade || gradeFilter;

  const importedQuestionCount = useMemo(
    () => questionPool.filter((q) => q.source === 'import').length,
    [questionPool]
  );

  const importBatches = useMemo(() => {
    const batchMap = new Map();
    questionPool
      .filter((q) => q.source === 'import')
      .forEach((q) => {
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
  }, [questionPool]);

  const availableTopics = useMemo(() => {
    const topicSet = new Set(questionPool.map((q) => (q.topic || '').trim()).filter(Boolean));
    return Array.from(topicSet);
  }, [questionPool]);

  const visibleQuestions = useMemo(() => {
    const keyword = keywordFilter.trim().toLowerCase();
    return questionPool.filter((item) => {
      if (sourceFilter === 'import' && item.source !== 'import') return false;
      if (sourceFilter === 'import' && batchFilter !== 'All') {
        const itemBatch = item.batchId || 'UNGROUPED';
        if (itemBatch !== batchFilter) return false;
      }
      const matchSubject = effectiveSubjectFilter === 'All' || item.subject === effectiveSubjectFilter;
      const matchGrade = effectiveGradeFilter === 'All' || String(item.grade) === String(effectiveGradeFilter);
      const matchTopic = topicFilter === 'All' || (item.topic || '').trim() === topicFilter;
      const matchDifficulty = difficultyFilter === 'All' || item.difficulty === difficultyFilter;
      const matchKeyword =
        !keyword ||
        (item.content || '').toLowerCase().includes(keyword) ||
        (item.topic || '').toLowerCase().includes(keyword) ||
        (item.subject || '').toLowerCase().includes(keyword);
      return matchSubject && matchGrade && matchTopic && matchDifficulty && matchKeyword;
    });
  }, [questionPool, sourceFilter, batchFilter, effectiveSubjectFilter, effectiveGradeFilter, topicFilter, difficultyFilter, keywordFilter]);

  const allVisibleChecked =
    visibleQuestions.length > 0 && visibleQuestions.every((item) => checkedIds.includes(item._id));

  const toggleQuestionCheckbox = (questionId) => {
    setCheckedIds((prev) =>
      prev.includes(questionId) ? prev.filter((idVal) => idVal !== questionId) : [...prev, questionId]
    );
  };

  const handleToggleSelectAllVisible = () => {
    const visibleIds = visibleQuestions.map((item) => item._id);
    if (allVisibleChecked) {
      setCheckedIds((prev) => prev.filter((idVal) => !visibleIds.includes(idVal)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleAddCheckedToExam = () => {
    if (checkedIds.length === 0) {
      setBuilderNotice({ text: 'Vui lòng tích chọn ít nhất 1 câu hỏi trước khi thêm vào đề.', type: 'error' });
      return;
    }
    const merged = Array.from(new Set([...chosenQuestionIds, ...checkedIds]));
    setChosenQuestionIds(merged);
    setBuilderNotice({
      text: `Đã thêm các câu đã chọn vào đề thi (tổng cộng ${merged.length} câu trong đề).`,
      type: 'success'
    });
  };

  const handleClearAllSelection = () => {
    setCheckedIds([]);
    setChosenQuestionIds([]);
    setBuilderNotice({ text: 'Đã bỏ chọn toàn bộ câu hỏi.', type: 'info' });
  };

  const handleBulkDeleteImported = async () => {
    const hasBatch = sourceFilter === 'import' && batchFilter !== 'All' && batchFilter !== 'UNGROUPED';
    if (checkedIds.length === 0 && !hasBatch) {
      setBuilderNotice({ text: 'Vui lòng tick chọn câu hỏi hoặc chọn 1 đợt import để xóa nháp.', type: 'error' });
      return;
    }

    const confirmMsg =
      checkedIds.length > 0
        ? `Bạn có chắc muốn xóa ${checkedIds.length} câu hỏi đang tick không?`
        : `Bạn có chắc muốn xóa toàn bộ đợt import "${batchFilter}" không?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const authToken = localStorage.getItem('token');
      const bodyPayload = checkedIds.length > 0 ? { questionIds: checkedIds } : { batchId: batchFilter };
      const res = await fetch('http://localhost:5001/api/questions/bulk-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
        },
        body: JSON.stringify(bodyPayload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Xóa nháp thất bại');

      if (checkedIds.length > 0) {
        setQuestionPool((prev) => prev.filter((q) => !checkedIds.includes(q._id)));
        setChosenQuestionIds((prev) => prev.filter((idVal) => !checkedIds.includes(idVal)));
        setCheckedIds([]);
      } else {
        setQuestionPool((prev) => prev.filter((q) => q.batchId !== batchFilter));
        setBatchFilter('All');
      }
      setBuilderNotice({ text: data.message || 'Đã xóa nháp câu hỏi import.', type: 'success' });
    } catch (err) {
      setBuilderNotice({ text: err.message || 'Không thể xóa câu hỏi', type: 'error' });
    }
  };

  const openQuickEditModal = (questionItem, event) => {
    event.stopPropagation();
    setQuickEditError('');
    setQuickEditModal({
      _id: questionItem._id,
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
  };

  const saveQuickEditQuestion = async (event) => {
    event.preventDefault();
    setQuickEditError('');

    const trimmedContent = quickEditModal.content.trim();
    const trimmedOpts = [
      quickEditModal.optionA.trim(),
      quickEditModal.optionB.trim(),
      quickEditModal.optionC.trim(),
      quickEditModal.optionD.trim()
    ];

    if (!trimmedContent) {
      setQuickEditError('Vui lòng nhập nội dung câu hỏi.');
      return;
    }
    if (trimmedOpts.some((opt) => !opt)) {
      setQuickEditError('Vui lòng nhập đầy đủ cả 4 phương án A, B, C, D.');
      return;
    }
    if (!['A', 'B', 'C', 'D'].includes(quickEditModal.correctAnswer)) {
      setQuickEditError('Vui lòng chọn đáp án đúng hợp lệ (A, B, C hoặc D).');
      return;
    }

    try {
      const authToken = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/questions/${quickEditModal._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
        },
        body: JSON.stringify({
          subject: quickEditModal.subject,
          grade: quickEditModal.grade,
          topic: quickEditModal.topic.trim(),
          difficulty: quickEditModal.difficulty,
          content: trimmedContent,
          options: [
            { key: 'A', text: trimmedOpts[0] },
            { key: 'B', text: trimmedOpts[1] },
            { key: 'C', text: trimmedOpts[2] },
            { key: 'D', text: trimmedOpts[3] }
          ],
          correctAnswer: quickEditModal.correctAnswer,
          explanation: quickEditModal.explanation.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setQuickEditError(data.message || 'Cập nhật thất bại');
        return;
      }

      const updatedDoc = data.question || data;
      setQuestionPool((prev) => prev.map((item) => (item._id === updatedDoc._id ? updatedDoc : item)));
      setQuickEditModal(null);
      setBuilderNotice({
        text: data.warning
          ? `${data.message} ⚠️ ${data.warning}`
          : (data.message || 'Đã cập nhật câu hỏi thành công!'),
        type: data.warning ? 'info' : 'success'
      });
    } catch {
      setQuickEditError('Lỗi kết nối máy chủ khi cập nhật câu hỏi.');
    }
  };

  const handlePickRandomQuestions = () => {
    setBuilderNotice({ text: '', type: '' });
    const rawVal = String(randomCountInput || '').trim();
    if (!/^[1-9]\d*$/.test(rawVal)) {
      setBuilderNotice({ text: 'Số câu ngẫu nhiên phải là số nguyên dương lớn hơn 0.', type: 'error' });
      return;
    }
    const desiredCount = Number(rawVal);
    if (desiredCount > visibleQuestions.length) {
      setBuilderNotice({
        text: `Số câu ngẫu nhiên (${desiredCount}) vượt quá tổng số câu hỏi hiện có theo bộ lọc (${visibleQuestions.length}).`,
        type: 'error'
      });
      return;
    }

    const shuffled = [...visibleQuestions];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const pickedIds = shuffled.slice(0, desiredCount).map((q) => q._id);
    setCheckedIds(pickedIds);
    setChosenQuestionIds(pickedIds);
    setBuilderNotice({
      text: `Đã chọn ngẫu nhiên ${pickedIds.length} câu hỏi và gắn vào đề thi.`,
      type: 'success'
    });
  };

  const handleDeleteExam = async (examItem) => {
    if (!window.confirm(`Bạn có chắc muốn xóa đề thi "${examItem.title}" không?`)) return;

    try {
      const authToken = localStorage.getItem('token');
      const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
      let res = await fetch(`http://localhost:5001/api/exams/${examItem._id}`, {
        method: 'DELETE',
        headers
      });
      let data = await res.json();

      if (res.status === 409 && data.requiresConfirm) {
        const forceConfirmed = window.confirm(`⚠️ CẢNH BÁO: ${data.message}`);
        if (!forceConfirmed) return;
        res = await fetch(`http://localhost:5001/api/exams/${examItem._id}?force=true`, {
          method: 'DELETE',
          headers
        });
        data = await res.json();
      }

      if (!res.ok) {
        alert(data.message || 'Không thể xóa đề thi');
        return;
      }

      setExistingExams((prev) => prev.filter((item) => item._id !== examItem._id));
      alert('Đã xóa đề thi thành công!');
    } catch {
      alert('Lỗi kết nối khi xóa đề thi');
    }
  };

  const publishAssessment = async (event) => {
    event.preventDefault();
    setBuilderNotice({ text: '', type: '' });

    const trimmedTitle = examConfig.title.trim();
    if (!trimmedTitle) {
      setBuilderNotice({ text: 'Vui lòng nhập tên bài thi / kỳ thi.', type: 'error' });
      return;
    }
    if (!examConfig.classId) {
      setBuilderNotice({ text: 'Vui lòng chọn lớp học được tham gia thi.', type: 'error' });
      return;
    }

    const durationRaw = String(examConfig.durationMinutes ?? '').trim();
    if (!/^[1-9]\d*$/.test(durationRaw)) {
      setBuilderNotice({
        text: 'Thời lượng thi phải là số nguyên dương lớn hơn 0 (không chứa chữ, số âm hoặc ký tự đặc biệt).',
        type: 'error'
      });
      return;
    }

    if (!examConfig.startTime || !examConfig.endTime) {
      setBuilderNotice({ text: 'Vui lòng chọn thời gian mở đề và thời gian đóng đề.', type: 'error' });
      return;
    }

    const openDate = new Date(examConfig.startTime);
    const closeDate = new Date(examConfig.endTime);
    if (Number.isNaN(openDate.getTime()) || Number.isNaN(closeDate.getTime()) || openDate >= closeDate) {
      setBuilderNotice({ text: 'Thời gian mở đề phải nhỏ hơn thời gian đóng đề.', type: 'error' });
      return;
    }

    const finalQuestionIds = chosenQuestionIds.length > 0 ? chosenQuestionIds : checkedIds;
    if (finalQuestionIds.length === 0) {
      setBuilderNotice({ text: 'Vui lòng chọn ít nhất 1 câu hỏi cho đề thi!', type: 'error' });
      return;
    }

    const authToken = localStorage.getItem('token');
    const cachedAccount = JSON.parse(localStorage.getItem('currentUser') || '{}');

    const requestBody = {
      ...examConfig,
      title: trimmedTitle,
      durationMinutes: Number(durationRaw),
      questionIds: finalQuestionIds,
      creator: cachedAccount.id || cachedAccount._id
    };

    try {
      const res = await fetch('http://localhost:5001/api/exams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': authToken ? `Bearer ${authToken}` : ''
        },
        body: JSON.stringify(requestBody)
      });

      const responseData = await res.json();
      if (res.ok) {
        alert('Tạo bài thi thành công!');
        routerNavigate('/teacher/history', { state: { selectedExamId: responseData.examId } });
      } else {
        setBuilderNotice({ text: responseData.message || 'Không thể tạo bài thi', type: 'error' });
      }
    } catch {
      setBuilderNotice({ text: 'Lỗi kết nối đến server!', type: 'error' });
    }
  };

  const finalAttachedCount = chosenQuestionIds.length > 0 ? chosenQuestionIds.length : checkedIds.length;

  return (
    <div className="teacher-bg">
      <TeacherSidebarShell />
      <div className="create-exam-container">
        <div className="page-header">
          <h2>Tạo Bài Thi Từ Ngân Hàng</h2>
        </div>

        {builderNotice.text && (
          <div
            style={{
              marginBottom: '16px',
              padding: '12px 16px',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: 600,
              background:
                builderNotice.type === 'error'
                  ? '#fef2f2'
                  : builderNotice.type === 'success'
                    ? '#ecfdf5'
                    : '#eff6ff',
              color:
                builderNotice.type === 'error'
                  ? '#b91c1c'
                  : builderNotice.type === 'success'
                    ? '#065f46'
                    : '#1d4ed8',
              border: `1px solid ${
                builderNotice.type === 'error'
                  ? '#fecaca'
                  : builderNotice.type === 'success'
                    ? '#a7f3d0'
                    : '#bfdbfe'
              }`
            }}
          >
            {builderNotice.text}
          </div>
        )}

        <form onSubmit={publishAssessment} noValidate className="exam-layout">
          <div className="settings-card">
            <h3 className="card-title">Cấu hình bài thi</h3>

            <div className="form-group">
              <label className="form-label">Tiêu đề bài thi</label>
              <input
                type="text"
                placeholder="Ví dụ: Kiểm tra 1 tiết Toán 12"
                className="form-control"
                value={examConfig.title}
                onChange={(e) => setExamConfig({ ...examConfig, title: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Gán cho lớp học</label>
              <select
                className="form-control"
                value={examConfig.classId}
                onChange={(e) => setExamConfig({ ...examConfig, classId: e.target.value })}
              >
                <option value="">-- Chọn lớp tham gia thi --</option>
                {classroomList.map((cls) => (
                  <option key={cls._id} value={cls._id}>{cls.className} (Mã: {cls.joinCode})</option>
                ))}
              </select>
              <small style={{ color: '#666' }}>Chỉ học sinh trong lớp này mới thấy bài thi.</small>
            </div>

            <div className="form-group">
              <label className="form-label">Mô tả / Ghi chú</label>
              <textarea
                className="form-control"
                placeholder="Nhập hướng dẫn làm bài..."
                value={examConfig.description}
                onChange={(e) => setExamConfig({ ...examConfig, description: e.target.value })}
              ></textarea>
            </div>

            <div className="row-2-col">
              <div className="form-group">
                <label className="form-label">Môn học</label>
                <select
                  className="form-control"
                  value={examConfig.subject}
                  onChange={(e) => setExamConfig({ ...examConfig, subject: e.target.value })}
                >
                  <option value="">Chọn môn</option>
                  <option value="Toán">Toán</option>
                  <option value="Vật Lý">Vật Lý</option>
                  <option value="Hóa Học">Hóa Học</option>
                  <option value="Văn">Văn</option>
                  <option value="Sử">Sử</option>
                  <option value="Địa">Địa</option>
                  <option value="Tiếng Anh">Tiếng Anh</option>
                  <option value="Sinh Học">Sinh Học</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Khối lớp</label>
                <select
                  className="form-control"
                  value={examConfig.grade}
                  onChange={(e) => setExamConfig({ ...examConfig, grade: e.target.value })}
                >
                  <option value="">Chọn khối</option>
                  <option value="10">Khối 10</option>
                  <option value="11">Khối 11</option>
                  <option value="12">Khối 12</option>
                </select>
              </div>
            </div>

            <div className="row-2-col">
              <div className="form-group">
                <label className="form-label">Thời gian (phút)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  className="form-control"
                  placeholder="VD: 45"
                  value={examConfig.durationMinutes}
                  onChange={(e) => setExamConfig({ ...examConfig, durationMinutes: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Điểm đạt</label>
                <input
                  type="number"
                  min={0}
                  className="form-control"
                  value={examConfig.passMark}
                  onChange={(e) => setExamConfig({ ...examConfig, passMark: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Thời gian mở đề</label>
              <input
                type="datetime-local"
                className="form-control"
                value={examConfig.startTime}
                onChange={(e) => setExamConfig({ ...examConfig, startTime: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Thời gian đóng đề</label>
              <input
                type="datetime-local"
                className="form-control"
                value={examConfig.endTime}
                onChange={(e) => setExamConfig({ ...examConfig, endTime: e.target.value })}
              />
            </div>

            <div className="checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={examConfig.randomizeQuestions}
                  onChange={(e) => setExamConfig({ ...examConfig, randomizeQuestions: e.target.checked })}
                />
                Đảo ngẫu nhiên câu hỏi
              </label>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={examConfig.showAnswersAfterExam}
                  onChange={(e) => setExamConfig({ ...examConfig, showAnswersAfterExam: e.target.checked })}
                />
                Hiển thị đáp án sau khi nộp
              </label>
            </div>

            <button type="submit" className="btn-submit">
              TẠO BÀI THI ({finalAttachedCount} câu)
            </button>
          </div>

          <div className="bank-card">
            <div className="bank-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
              <h3 className="card-title" style={{ marginBottom: 0, border: 'none' }}>
                Ngân hàng câu hỏi ({visibleQuestions.length}/{questionPool.length})
              </h3>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setSourceFilter('all');
                    setBatchFilter('All');
                  }}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '999px',
                    border: '1px solid #cbd5e1',
                    background: sourceFilter === 'all' ? '#4f46e5' : '#fff',
                    color: sourceFilter === 'all' ? '#fff' : '#334155',
                    fontSize: '12.5px',
                    fontWeight: 700
                  }}
                >
                  Tất cả ({questionPool.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSourceFilter('import')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '999px',
                    border: '1px solid #a7f3d0',
                    background: sourceFilter === 'import' ? '#059669' : '#ecfdf5',
                    color: sourceFilter === 'import' ? '#fff' : '#065f46',
                    fontSize: '12.5px',
                    fontWeight: 700
                  }}
                >
                  Đã import ({importedQuestionCount})
                </button>
                <span style={{ color: '#4f46e5', fontSize: '13px', fontWeight: 700 }}>Tick: {checkedIds.length}</span>
                <span style={{ color: '#059669', fontSize: '13px', fontWeight: 700 }}>Trong đề: {chosenQuestionIds.length}</span>
              </div>
            </div>

            {importedBundleMeta ? (
              <div className="import-banner">
                <div style={{ flex: 1 }}>
                  <strong>Nguồn import:</strong> {importedBundleMeta.fileName} — Khối {importedBundleMeta.grade} / {importedBundleMeta.subject}
                  <div style={{ color: '#6b7280', marginTop: 6 }}>Hệ thống tìm thấy bộ câu hỏi được import trong trình duyệt.</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => {
                      try {
                        const parsed = JSON.parse(localStorage.getItem('importedQuestions') || '[]');
                        if (Array.isArray(parsed) && parsed.length) {
                          setQuestionPool(parsed);
                          setCheckedIds([]);
                          setChosenQuestionIds([]);
                        }
                      } catch (err) {
                        console.error('Apply import failed', err);
                      }
                    }}
                  >
                    Sử dụng bộ import
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => {
                      localStorage.removeItem('importedQuestions');
                      localStorage.removeItem('importedMeta');
                      setImportedBundleMeta(null);
                      loadQuestionPool();
                    }}
                  >
                    Xóa import
                  </button>
                </div>
              </div>
            ) : null}

            <div className="bank-filters" style={{ flexWrap: 'wrap' }}>
              <input
                type="text"
                className="filter-select"
                style={{ flex: '1 1 200px' }}
                placeholder="Tìm từ khóa nội dung / chủ đề..."
                value={keywordFilter}
                onChange={(e) => setKeywordFilter(e.target.value)}
              />
              {sourceFilter === 'import' && (
                <select
                  className="filter-select"
                  value={batchFilter}
                  onChange={(e) => setBatchFilter(e.target.value)}
                  style={{ borderColor: '#10b981', background: '#f0fdf4' }}
                >
                  <option value="All">Tất cả đợt import ({importBatches.length})</option>
                  {importBatches.map((batch) => (
                    <option key={batch.batchId} value={batch.batchId}>
                      {batch.batchId} ({batch.count} câu)
                    </option>
                  ))}
                </select>
              )}
              <select
                className="filter-select"
                value={effectiveSubjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                disabled={isLoading || !!examConfig.subject}
              >
                <option value="All">Tất cả môn</option>
                <option value="Toán">Toán</option>
                <option value="Vật Lý">Vật Lý</option>
                <option value="Hóa Học">Hóa Học</option>
                <option value="Văn">Văn</option>
                <option value="Sử">Sử</option>
                <option value="Địa">Địa</option>
                <option value="Tiếng Anh">Tiếng Anh</option>
                <option value="Sinh Học">Sinh Học</option>
              </select>
              <select
                className="filter-select"
                value={effectiveGradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                disabled={isLoading || !!examConfig.grade}
              >
                <option value="All">Tất cả khối</option>
                <option value="10">Khối 10</option>
                <option value="11">Khối 11</option>
                <option value="12">Khối 12</option>
              </select>
              <select
                className="filter-select"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                disabled={isLoading}
              >
                <option value="All">Tất cả chủ đề</option>
                {availableTopics.map((topicName) => (
                  <option key={topicName} value={topicName}>{topicName}</option>
                ))}
              </select>
              <select
                className="filter-select"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                disabled={isLoading}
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
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                marginBottom: '12px'
              }}
            >
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={allVisibleChecked}
                    onChange={handleToggleSelectAllVisible}
                    disabled={visibleQuestions.length === 0}
                  />
                  Chọn tất cả theo bộ lọc
                </label>
                <button
                  type="button"
                  onClick={handleAddCheckedToExam}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#4f46e5',
                    color: '#fff',
                    fontSize: '13px',
                    fontWeight: 600
                  }}
                >
                  Thêm các câu đã chọn
                </button>
                <button
                  type="button"
                  onClick={handleClearAllSelection}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                    color: '#334155',
                    fontSize: '13px',
                    fontWeight: 600
                  }}
                >
                  Bỏ chọn hàng loạt
                </button>
                {sourceFilter === 'import' && (
                  <button
                    type="button"
                    onClick={handleBulkDeleteImported}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #fecaca',
                      background: '#fef2f2',
                      color: '#dc2626',
                      fontSize: '13px',
                      fontWeight: 600
                    }}
                  >
                    Xóa nháp import
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Số câu ngẫu nhiên"
                  value={randomCountInput}
                  onChange={(e) => setRandomCountInput(e.target.value)}
                  style={{
                    width: '140px',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px'
                  }}
                />
                <button
                  type="button"
                  onClick={handlePickRandomQuestions}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#059669',
                    color: '#fff',
                    fontSize: '13px',
                    fontWeight: 600
                  }}
                >
                  Chọn ngẫu nhiên
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="loading-spinner">Đang tải câu hỏi...</div>
            ) : (
              <div className="question-list">
                {visibleQuestions.length > 0 ? (
                  visibleQuestions.map((question) => {
                    const isChecked = checkedIds.includes(question._id);
                    const isAttached = chosenQuestionIds.includes(question._id);
                    return (
                      <div
                        key={question._id}
                        className={`question-item ${isChecked || isAttached ? 'selected' : ''}`}
                        onClick={() => toggleQuestionCheckbox(question._id)}
                      >
                        <input
                          type="checkbox"
                          className="q-checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                        />
                        <div className="q-content">
                          <div className="q-tags" style={{ justifyContent: 'space-between', width: '100%' }}>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                              <span className="tag subject">{question.subject}</span>
                              <span className="tag grade">{question.grade ? `K${question.grade}` : ''}</span>
                              {question.topic && <span className="tag">{question.topic}</span>}
                              <span className={`tag ${question.difficulty}`}>{question.difficulty}</span>
                              {question.source === 'import' && (
                                <span className="tag" style={{ background: '#e0f2fe', color: '#0369a1' }}>
                                  Import
                                </span>
                              )}
                              {isAttached && (
                                <span className="tag" style={{ background: '#d1fae5', color: '#065f46' }}>
                                  ✓ Đã gắn vào đề
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => openQuickEditModal(question, e)}
                              style={{
                                padding: '3px 10px',
                                borderRadius: '6px',
                                border: '1px solid #c7d2fe',
                                background: '#eef2ff',
                                color: '#4338ca',
                                fontSize: '12px',
                                fontWeight: 600
                              }}
                            >
                              Sửa
                            </button>
                          </div>
                          <div className="q-text"><FormulaText text={question.content} /></div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ textAlign: 'center', padding: '20px', color: '#6b7280' }}>
                    Không tìm thấy câu hỏi phù hợp.
                  </div>
                )}
              </div>
            )}
          </div>
        </form>

        {existingExams.length > 0 && (
          <div className="bank-card" style={{ marginTop: '24px' }}>
            <h3 className="card-title">Đề thi đã tạo ({existingExams.length})</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                    <th style={{ padding: '10px 8px' }}>Tiêu đề</th>
                    <th style={{ padding: '10px 8px' }}>Số câu</th>
                    <th style={{ padding: '10px 8px' }}>Thời lượng</th>
                    <th style={{ padding: '10px 8px' }}>Mở đề</th>
                    <th style={{ padding: '10px 8px' }}>Đóng đề</th>
                    <th style={{ padding: '10px 8px' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {existingExams.slice(0, 10).map((ex) => (
                    <tr key={ex._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 8px', fontWeight: 600 }}>{ex.title}</td>
                      <td style={{ padding: '10px 8px' }}>{ex.questions?.length || 0}</td>
                      <td style={{ padding: '10px 8px' }}>{ex.durationMinutes || 45} phút</td>
                      <td style={{ padding: '10px 8px' }}>{ex.startTime ? new Date(ex.startTime).toLocaleString('vi-VN') : '—'}</td>
                      <td style={{ padding: '10px 8px' }}>{ex.endTime ? new Date(ex.endTime).toLocaleString('vi-VN') : '—'}</td>
                      <td style={{ padding: '10px 8px' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteExam(ex)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '6px',
                            border: '1px solid #fecaca',
                            background: '#fef2f2',
                            color: '#dc2626',
                            fontWeight: 600,
                            fontSize: '13px'
                          }}
                        >
                          Xóa đề
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {quickEditModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1200,
              padding: '16px'
            }}
          >
            <div
              style={{
                background: '#fff',
                borderRadius: '16px',
                maxWidth: '720px',
                width: '100%',
                maxHeight: '90vh',
                overflowY: 'auto',
                padding: '24px',
                boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)'
              }}
            >
              <h3 style={{ marginTop: 0, marginBottom: '14px' }}>Sửa trực tiếp câu hỏi</h3>
              <form onSubmit={saveQuickEditQuestion} noValidate>
                <div className="row-2-col">
                  <div className="form-group">
                    <label className="form-label">Môn học</label>
                    <select
                      className="form-control"
                      value={quickEditModal.subject}
                      onChange={(e) => setQuickEditModal({ ...quickEditModal, subject: e.target.value })}
                    >
                      <option value="Toán">Toán</option>
                      <option value="Vật Lý">Vật Lý</option>
                      <option value="Hóa Học">Hóa Học</option>
                      <option value="Tiếng Anh">Tiếng Anh</option>
                      <option value="Ngữ văn">Ngữ văn</option>
                      <option value="Sinh Học">Sinh Học</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Khối lớp</label>
                    <select
                      className="form-control"
                      value={quickEditModal.grade}
                      onChange={(e) => setQuickEditModal({ ...quickEditModal, grade: e.target.value })}
                    >
                      <option value="10">Khối 10</option>
                      <option value="11">Khối 11</option>
                      <option value="12">Khối 12</option>
                    </select>
                  </div>
                </div>

                <div className="row-2-col">
                  <div className="form-group">
                    <label className="form-label">Chủ đề</label>
                    <input
                      type="text"
                      className="form-control"
                      value={quickEditModal.topic}
                      onChange={(e) => setQuickEditModal({ ...quickEditModal, topic: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Độ khó</label>
                    <select
                      className="form-control"
                      value={quickEditModal.difficulty}
                      onChange={(e) => setQuickEditModal({ ...quickEditModal, difficulty: e.target.value })}
                    >
                      <option value="easy">Dễ</option>
                      <option value="medium">Trung bình</option>
                      <option value="hard">Khó</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Nội dung câu hỏi (hỗ trợ LaTeX)</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    value={quickEditModal.content}
                    onChange={(e) => setQuickEditModal({ ...quickEditModal, content: e.target.value })}
                  />
                  {quickEditModal.content && (
                    <div style={{ marginTop: '6px', padding: '8px 10px', background: '#f8fafc', borderRadius: '6px', fontSize: '13.5px', border: '1px solid #e2e8f0' }}>
                      <strong>Xem trước LaTeX: </strong>
                      <FormulaText text={quickEditModal.content} />
                    </div>
                  )}
                </div>

                <div className="row-2-col">
                  <div className="form-group">
                    <label className="form-label">Đáp án A</label>
                    <input
                      type="text"
                      className="form-control"
                      value={quickEditModal.optionA}
                      onChange={(e) => setQuickEditModal({ ...quickEditModal, optionA: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Đáp án B</label>
                    <input
                      type="text"
                      className="form-control"
                      value={quickEditModal.optionB}
                      onChange={(e) => setQuickEditModal({ ...quickEditModal, optionB: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Đáp án C</label>
                    <input
                      type="text"
                      className="form-control"
                      value={quickEditModal.optionC}
                      onChange={(e) => setQuickEditModal({ ...quickEditModal, optionC: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Đáp án D</label>
                    <input
                      type="text"
                      className="form-control"
                      value={quickEditModal.optionD}
                      onChange={(e) => setQuickEditModal({ ...quickEditModal, optionD: e.target.value })}
                    />
                  </div>
                </div>

                <div className="row-2-col">
                  <div className="form-group">
                    <label className="form-label">Đáp án đúng</label>
                    <select
                      className="form-control"
                      value={quickEditModal.correctAnswer}
                      onChange={(e) => setQuickEditModal({ ...quickEditModal, correctAnswer: e.target.value })}
                    >
                      <option value="A">Đáp án A</option>
                      <option value="B">Đáp án B</option>
                      <option value="C">Đáp án C</option>
                      <option value="D">Đáp án D</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Giải thích</label>
                    <input
                      type="text"
                      className="form-control"
                      value={quickEditModal.explanation}
                      onChange={(e) => setQuickEditModal({ ...quickEditModal, explanation: e.target.value })}
                    />
                  </div>
                </div>

                {quickEditError && (
                  <div style={{ marginBottom: '12px', padding: '10px 12px', borderRadius: '8px', background: '#fef2f2', color: '#b91c1c', fontSize: '13.5px', fontWeight: 600 }}>
                    {quickEditError}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '12px' }}>
                  <button
                    type="button"
                    onClick={() => setQuickEditModal(null)}
                    style={{ padding: '9px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 600 }}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    style={{ padding: '9px 18px', borderRadius: '8px', border: 'none', background: '#4f46e5', color: '#fff', fontWeight: 700 }}
                  >
                    Lưu thay đổi
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ExamBuilderPage;
