import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import FormulaText from '../../components/FormulaText';
import './AdminQuestionCatalogPage.css';

const DIFFICULTY_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };
const DIFFICULTY_RANK = { easy: 1, medium: 2, hard: 3 };

function AdminQuestionCatalogPage() {
  const routerNavigate = useNavigate();
  const [questionPool, setQuestionPool] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortState, setSortState] = useState({ key: null, direction: 'asc' });
  const [selectedQuestionId, setSelectedQuestionId] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [actionNotice, setActionNotice] = useState('');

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
    let copiedList = [...questionPool];

    if (activeSearch) {
      const keyword = activeSearch.toLowerCase();
      copiedList = copiedList.filter((item) => {
        const contentText = (item.content || '').toLowerCase();
        const subjectText = (item.subject || '').toLowerCase();
        const gradeText = String(item.grade || '').toLowerCase();
        const diffLabel = (DIFFICULTY_LABELS[item.difficulty] || item.difficulty || '').toLowerCase();
        return (
          contentText.includes(keyword) ||
          subjectText.includes(keyword) ||
          gradeText.includes(keyword) ||
          diffLabel.includes(keyword)
        );
      });
    }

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
  }, [questionPool, sortState, activeSearch]);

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

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) {
      setActionNotice('Vui lòng nhập từ khóa tìm kiếm câu hỏi.');
      return;
    }
    setActionNotice('');
    setActiveSearch(trimmed);
  };

  const handleResetSearch = () => {
    setSearchInput('');
    setActiveSearch('');
    setActionNotice('');
  };

  const removeQuestionItem = async (questionId) => {
    if (!window.confirm('Bạn có chắc muốn xóa câu hỏi này? Hành động này không thể hoàn tác.')) return;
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
      if (selectedQuestionId === questionId) setSelectedQuestionId('');
      setActionNotice('');
    } catch {
      alert('Không thể xóa câu hỏi');
    }
  };

  const handleEditSelected = () => {
    if (!selectedQuestionId) {
      setActionNotice('Vui lòng chọn câu hỏi cần sửa trước khi thao tác.');
      return;
    }
    routerNavigate(`/admin/create-question?id=${selectedQuestionId}`);
  };

  const handleDeleteSelected = () => {
    if (!selectedQuestionId) {
      setActionNotice('Vui lòng chọn câu hỏi cần xóa trước khi thao tác.');
      return;
    }
    removeQuestionItem(selectedQuestionId);
  };

  return (
    <div className="admin-bg">
      <AdminSidebarShell />
      <div className="admin-container">
        <div className="table-card">
          <div className="table-card-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
            <h2>Danh sách câu hỏi</h2>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="btn-action" onClick={handleEditSelected}>
                Sửa câu hỏi đã chọn
              </button>
              <button type="button" className="btn-action btn-delete" onClick={handleDeleteSelected}>
                Xóa câu hỏi đã chọn
              </button>
              <button className="btn-create" onClick={() => routerNavigate('/admin/create-question')}>
                Thêm câu hỏi
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            noValidate
            style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo nội dung câu hỏi, môn học, khối lớp hoặc độ khó..."
              style={{
                flex: 1,
                minWidth: '240px',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '14px'
              }}
            />
            <button type="submit" className="btn-action" style={{ padding: '9px 16px' }}>
              Tìm kiếm
            </button>
            {activeSearch && (
              <button type="button" className="btn-action" onClick={handleResetSearch} style={{ padding: '9px 14px' }}>
                Đặt lại
              </button>
            )}
          </form>

          {actionNotice && (
            <div
              style={{
                marginBottom: '14px',
                padding: '10px 14px',
                borderRadius: '8px',
                background: '#fef2f2',
                color: '#b91c1c',
                border: '1px solid #fecaca',
                fontSize: '14px',
                fontWeight: 500
              }}
            >
              {actionNotice}
            </div>
          )}

          {isLoading ? (
            <p style={{ textAlign: 'center', color: '#6b7280' }}>Đang tải ...</p>
          ) : (
            <table className="questions-table">
              <thead>
                <tr>
                  <th style={{ width: '5%' }}>Chọn</th>
                  <th onClick={() => toggleSortColumn(null)} className="sortable">STT {renderSortIndicator(null)}</th>
                  <th>Nội dung câu hỏi</th>
                  <th onClick={() => toggleSortColumn('subject')} className="sortable">Môn {renderSortIndicator('subject')}</th>
                  <th onClick={() => toggleSortColumn('grade')} className="sortable">Khối {renderSortIndicator('grade')}</th>
                  <th onClick={() => toggleSortColumn('difficulty')} className="sortable">Độ khó {renderSortIndicator('difficulty')}</th>
                  <th>Đáp án</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {orderedQuestions.map((question, idx) => {
                  const isSelected = selectedQuestionId === question._id;
                  return (
                    <tr
                      key={question._id}
                      onClick={() => {
                        setSelectedQuestionId(question._id);
                        setActionNotice('');
                      }}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: isSelected ? '#eef2ff' : undefined
                      }}
                    >
                      <td>
                        <input
                          type="radio"
                          name="selectedQuestion"
                          checked={isSelected}
                          onChange={() => {
                            setSelectedQuestionId(question._id);
                            setActionNotice('');
                          }}
                        />
                      </td>
                      <td>{idx + 1}</td>
                      <td style={{ maxWidth: '320px' }}>
                        <FormulaText text={question.content} />
                      </td>
                      <td style={{ fontWeight: 600 }}>{question.subject}</td>
                      <td>{question.grade}</td>
                      <td>{DIFFICULTY_LABELS[question.difficulty] || question.difficulty}</td>
                      <td style={{ fontWeight: 700, color: '#059669' }}>{question.correctAnswer}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="action-buttons">
                          <button
                            className="btn-action"
                            onClick={() => routerNavigate(`/admin/create-question?id=${question._id}`)}
                          >
                            Sửa
                          </button>
                          <button
                            className="btn-action btn-delete"
                            onClick={() => removeQuestionItem(question._id)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {orderedQuestions.length === 0 && (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: '#6b7280' }}>
                      {activeSearch ? 'Không tìm thấy câu hỏi phù hợp với từ khóa.' : 'Chưa có câu hỏi nào trong ngân hàng.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminQuestionCatalogPage;
