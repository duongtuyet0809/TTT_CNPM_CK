import React, { useEffect, useState, useMemo } from 'react';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import './AdminQuestionCatalogPage.css';

const DIFFICULTY_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };
const DIFFICULTY_RANK = { easy: 1, medium: 2, hard: 3 };

function AdminQuestionCatalogPage() {
  const [questionPool, setQuestionPool] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortState, setSortState] = useState({ key: null, direction: 'asc' });

  useEffect(() => {
    const loadQuestionPool = async () => {
      try {
        const res = await fetch('/api/questions');
        const payload = await res.json();
        setQuestionPool(Array.isArray(payload) ? payload : []);
      } catch (err) {
        console.error('Fetch questions error', err);
        setQuestionPool([]);
      } finally {
        setIsLoading(false);
      }
    };
    loadQuestionPool();
  }, []);

  const orderedQuestions = useMemo(() => {
    const copiedList = [...questionPool];
    if (sortState.key !== null) {
      copiedList.sort((leftItem, rightItem) => {
        let leftVal = leftItem[sortState.key];
        let rightVal = rightItem[sortState.key];

        if (sortState.key === 'difficulty') {
          leftVal = DIFFICULTY_RANK[leftItem.difficulty] || 0;
          rightVal = DIFFICULTY_RANK[rightItem.difficulty] || 0;
        }

        if (leftVal < rightVal) return sortState.direction === 'asc' ? -1 : 1;
        if (leftVal > rightVal) return sortState.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return copiedList;
  }, [questionPool, sortState]);

  const toggleSortColumn = (columnKey) => {
    let nextDirection = 'asc';
    if (sortState.key === columnKey && sortState.direction === 'asc') {
      nextDirection = 'desc';
    }
    setSortState({ key: columnKey, direction: nextDirection });
  };

  const renderSortIndicator = (columnKey) => {
    if (sortState.key !== columnKey) return '↕️';
    return sortState.direction === 'asc' ? '🔼' : '🔽';
  };

  const removeQuestionItem = async (questionId) => {
    if (!window.confirm('Bạn có chắc muốn xóa câu hỏi này?')) return;
    try {
      const authToken = localStorage.getItem('token');
      const reqHeaders = {};
      if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;
      const res = await fetch(`/api/questions/${questionId}`, {
        method: 'DELETE',
        headers: reqHeaders
      });
      if (!res.ok) throw new Error('Xóa thất bại');
      setQuestionPool((prev) => prev.filter((item) => item._id !== questionId));
    } catch {
      alert('Không thể xóa câu hỏi');
    }
  };

  return (
    <div className="admin-bg">
      <AdminSidebarShell />
      <div className="admin-container">
        <div className="table-card">
          <div className="table-card-header">
            <h2>Danh sách câu hỏi</h2>
            <button className="btn-create" onClick={() => { window.location.href = '/admin/create-question'; }}>Thêm câu hỏi</button>
          </div>

          {isLoading ? (
            <p style={{ textAlign: 'center', color: '#6b7280' }}>Đang tải ...</p>
          ) : (
            <table className="questions-table">
              <thead>
                <tr>
                  <th onClick={() => toggleSortColumn(null)} className="sortable">STT {renderSortIndicator(null)}</th>
                  <th onClick={() => toggleSortColumn('subject')} className="sortable">Môn {renderSortIndicator('subject')}</th>
                  <th onClick={() => toggleSortColumn('grade')} className="sortable">Khối {renderSortIndicator('grade')}</th>
                  <th onClick={() => toggleSortColumn('difficulty')} className="sortable">Độ khó {renderSortIndicator('difficulty')}</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {orderedQuestions.map((question, idx) => (
                  <tr key={question._id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{question.subject}</td>
                    <td>{question.grade}</td>
                    <td>{DIFFICULTY_LABELS[question.difficulty] || question.difficulty}</td>
                    <td>
                      <div className="action-buttons">
                        <button className="btn-action" onClick={() => { window.location.href = `/admin/create-question?id=${question._id}`; }}>Sửa</button>
                        <button className="btn-action btn-delete" onClick={() => removeQuestionItem(question._id)}>Xóa</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminQuestionCatalogPage;
