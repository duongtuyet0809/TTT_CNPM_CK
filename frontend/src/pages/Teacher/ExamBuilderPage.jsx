import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import FormulaText from '../../components/FormulaText';
import './ExamBuilderPage.css';

function ExamBuilderPage() {
  const routerNavigate = useNavigate();
  const [questionPool, setQuestionPool] = useState([]);
  const [classroomList, setClassroomList] = useState([]);
  const [chosenQuestionIds, setChosenQuestionIds] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [subjectFilter, setSubjectFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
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
    durationMinutes: 45,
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
      setQuestionPool(payload);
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
          setQuestionPool(payload);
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
        if (activeMount) setClassroomList(payload);
      })
      .catch((err) => console.error('Lỗi lấy danh sách lớp:', err));

    return () => {
      activeMount = false;
    };
  }, []);

  const effectiveSubjectFilter = examConfig.subject || subjectFilter;
  const effectiveGradeFilter = examConfig.grade || gradeFilter;

  const visibleQuestions = questionPool.filter((item) => {
    const matchSubject = effectiveSubjectFilter === 'All' || item.subject === effectiveSubjectFilter;
    const matchDifficulty = difficultyFilter === 'All' || item.difficulty === difficultyFilter;
    const matchGrade = effectiveGradeFilter === 'All' || item.grade === effectiveGradeFilter;
    return matchSubject && matchDifficulty && matchGrade;
  });

  const toggleQuestionSelection = (questionId) => {
    setChosenQuestionIds((prev) =>
      prev.includes(questionId) ? prev.filter((idVal) => idVal !== questionId) : [...prev, questionId]
    );
  };

  const publishAssessment = async (event) => {
    event.preventDefault();

    if (!examConfig.title) return alert('Vui lòng nhập tiêu đề bài thi');
    if (!examConfig.classId) return alert('Vui lòng chọn lớp học được tham gia thi');
    if (!examConfig.startTime || !examConfig.endTime) return alert('Vui lòng chọn thời gian bắt đầu và kết thúc');
    if (chosenQuestionIds.length === 0) return alert('Vui lòng chọn ít nhất 1 câu hỏi từ ngân hàng!');

    const authToken = localStorage.getItem('token');
    const cachedAccount = JSON.parse(localStorage.getItem('currentUser') || '{}');

    const requestBody = {
      ...examConfig,
      questionIds: chosenQuestionIds,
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

      if (res.ok) {
        const responseData = await res.json();
        alert('Tạo bài thi thành công!');
        routerNavigate('/teacher/history', { state: { selectedExamId: responseData.examId } });
      } else {
        const errPayload = await res.json();
        alert(`Lỗi: ${errPayload.message || 'Không thể tạo bài thi'}`);
      }
    } catch {
      alert('Lỗi kết nối đến server!');
    }
  };

  return (
    <div className="teacher-bg">
      <TeacherSidebarShell />
      <div className="create-exam-container">
        <div className="page-header">
          <h2>Tạo Bài Thi Từ Ngân Hàng</h2>
        </div>

        <form onSubmit={publishAssessment} className="exam-layout">
          <div className="settings-card">
            <h3 className="card-title">Cấu hình bài thi</h3>

            <div className="form-group">
              <label className="form-label">Tiêu đề bài thi</label>
              <input
                required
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
                required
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
                  type="number"
                  min={1}
                  className="form-control"
                  value={examConfig.durationMinutes}
                  onChange={(e) => setExamConfig({ ...examConfig, durationMinutes: Number(e.target.value) })}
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
                required
                className="form-control"
                value={examConfig.startTime}
                onChange={(e) => setExamConfig({ ...examConfig, startTime: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Thời gian đóng đề</label>
              <input
                type="datetime-local"
                required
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

            <button type="submit" className="btn-submit">TẠO BÀI THI</button>
          </div>

          <div className="bank-card">
            <div className="bank-header">
              <h3 className="card-title" style={{ marginBottom: 0, border: 'none' }}>
                Ngân hàng câu hỏi ({questionPool.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <div style={{ fontWeight: 600, color: '#00b894', marginTop: 6 }}>
                  Đã chọn: {chosenQuestionIds.length}
                </div>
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
                    onClick={async () => {
                      try {
                        const parsed = JSON.parse(localStorage.getItem('importedQuestions') || '[]');
                        if (Array.isArray(parsed) && parsed.length) {
                          setQuestionPool(parsed);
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

            <div className="bank-filters">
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

            {isLoading ? (
              <div className="loading-spinner">Đang tải câu hỏi...</div>
            ) : (
              <div className="question-list">
                {visibleQuestions.length > 0 ? (
                  visibleQuestions.map((question) => (
                    <div
                      key={question._id}
                      className={`question-item ${chosenQuestionIds.includes(question._id) ? 'selected' : ''}`}
                      onClick={() => toggleQuestionSelection(question._id)}
                    >
                      <input
                        type="checkbox"
                        className="q-checkbox"
                        checked={chosenQuestionIds.includes(question._id)}
                        readOnly
                      />
                      <div className="q-content">
                        <div className="q-tags">
                          <span className="tag subject">{question.subject}</span>
                          <span className="tag grade">{question.grade ? `K${question.grade}` : ''}</span>
                          <span className={`tag ${question.difficulty}`}>{question.difficulty}</span>
                        </div>
                        <div className="q-text"><FormulaText text={question.content} /></div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ textAlign: 'center', padding: '20px', color: '#6b7280' }}>
                    Không tìm thấy câu hỏi phù hợp.
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default ExamBuilderPage;
