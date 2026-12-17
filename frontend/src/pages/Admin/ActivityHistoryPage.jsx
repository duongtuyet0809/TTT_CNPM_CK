import React, { useState, useEffect } from 'react';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import './ActivityHistoryPage.css';

function ActivityHistoryPage() {
  const [activityItems, setActivityItems] = useState([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedAction, setSelectedAction] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let activeMount = true;

    const loadActivityEntries = async () => {
      setIsLoading(true);
      try {
        const queryParts = [];
        if (searchKeyword) queryParts.push(`search=${encodeURIComponent(searchKeyword)}`);
        if (selectedAction) queryParts.push(`action=${encodeURIComponent(selectedAction)}`);
        const endpointUrl = `http://localhost:5001/api/audit-log${queryParts.length ? '?' + queryParts.join('&') : ''}`;
        const res = await fetch(endpointUrl);
        const payload = await res.json();
        if (activeMount) {
          setActivityItems(Array.isArray(payload) ? payload : []);
        }
      } catch {
        if (activeMount) {
          setActivityItems([]);
        }
      } finally {
        if (activeMount) {
          setIsLoading(false);
        }
      }
    };

    loadActivityEntries();
    return () => {
      activeMount = false;
    };
  }, [searchKeyword, selectedAction, reloadTick]);

  const distinctActions = Array.from(new Set(activityItems.map((entry) => entry.action)));

  return (
    <div className="admin-bg">
      <AdminSidebarShell />
      <div className="admin-container">
        <div className="table-card">
          <h2>Lịch sử hoạt động người dùng</h2>
          <div className="audit-filter-bar">
            <input
              type="text"
              className="form-group-input"
              placeholder="Tìm kiếm theo tên người dùng..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
            />
            <select
              className="form-select"
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
            >
              <option value="">Tất cả hành động</option>
              {distinctActions.map((actionName, idx) => (
                <option key={idx} value={actionName}>{actionName}</option>
              ))}
            </select>
            <button
              type="button"
              className="btn-refresh"
              onClick={() => setReloadTick((tick) => tick + 1)}
              title="Làm mới dữ liệu"
            >
              Làm mới
            </button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="users-table">
              <thead>
                <tr>
                  <th style={{ width: '20%' }}>Người dùng</th>
                  <th style={{ width: '20%' }}>Hành động</th>
                  <th style={{ width: '20%' }}>Thời gian</th>
                  <th style={{ width: '40%' }}>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Đang tải...</td></tr>
                ) : activityItems.length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Không có dữ liệu</td></tr>
                ) : (
                  activityItems.map((entry, idx) => (
                    <tr key={entry._id || idx}>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{entry.user}</td>
                      <td><span className="audit-action-pill">{entry.action}</span></td>
                      <td>{new Date(entry.time).toLocaleString('vi-VN')}</td>
                      <td>{entry.detail}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ActivityHistoryPage;
