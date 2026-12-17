import React, { useEffect, useState } from 'react';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import AccountEditorPanel from './AccountEditorPanel';
import './AccountDirectoryPage.css';

function AccountDirectoryPage() {
  const [accountRows, setAccountRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeEditAccount, setActiveEditAccount] = useState(null);

  useEffect(() => {
    const loadAccountList = async () => {
      try {
        const authToken = localStorage.getItem('token');
        const reqHeaders = { 'Content-Type': 'application/json' };
        if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;

        const res = await fetch('http://localhost:5001/api/admin/users', { headers: reqHeaders });
        if (!res.ok) throw new Error('Network error');
        const payload = await res.json();
        setAccountRows(payload);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    loadAccountList();
  }, []);

  const removeAccountRow = async (accountId) => {
    if (!window.confirm('Bạn có chắc muốn xóa người dùng này không? Hành động này không thể hoàn tác.')) return;
    try {
      const authToken = localStorage.getItem('token');
      const reqHeaders = {};
      if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;

      const res = await fetch(`http://localhost:5001/api/admin/users/${accountId}`, {
        method: 'DELETE',
        headers: reqHeaders
      });
      if (!res.ok) throw new Error('Xóa thất bại');
      setAccountRows((prev) => prev.filter((item) => item._id !== accountId));
    } catch (err) {
      console.error(err);
      alert('Không thể xóa người dùng');
    }
  };

  const openEditorForAccount = (accountId, accountRecord) => {
    setActiveEditAccount({ ...accountRecord, _id: accountId });
  };

  const commitAccountEdit = async (accountId, updatePayload) => {
    try {
      const authToken = localStorage.getItem('token');
      const reqHeaders = { 'Content-Type': 'application/json' };
      if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;

      const res = await fetch(`http://localhost:5001/api/admin/users/${accountId}`, {
        method: 'PUT',
        headers: reqHeaders,
        body: JSON.stringify(updatePayload)
      });

      const responseData = await res.json();
      if (!res.ok) throw new Error(responseData.message || 'Cập nhật thất bại');

      alert('Cập nhật người dùng thành công!');
      setAccountRows((prev) =>
        prev.map((item) =>
          item._id === accountId ? { ...item, ...updatePayload, profile: updatePayload.profile } : item
        )
      );
      setActiveEditAccount(null);
    } catch (err) {
      console.error(err);
      alert('Không thể cập nhật người dùng');
    }
  };

  const renderRoleBadge = (roleCode) => {
    const labelText = roleCode === 'student' ? 'Học sinh' : roleCode === 'teacher' ? 'Giáo viên' : roleCode;
    return <span className={`role-badge ${roleCode}`}>{labelText}</span>;
  };

  const formatCreatedDate = (isoString) => {
    if (!isoString) return '---';
    return new Date(isoString).toLocaleDateString('vi-VN');
  };

  return (
    <div className="admin-bg">
      <AdminSidebarShell />

      <div className="admin-container">
        {activeEditAccount ? (
          <AccountEditorPanel
            user={activeEditAccount}
            onSave={commitAccountEdit}
            onCancel={() => setActiveEditAccount(null)}
          />
        ) : (
          <div className="table-card">
            <h2>Danh sách người dùng</h2>
            {isLoading ? (
              <p style={{ textAlign: 'center', color: '#6b7280' }}>Đang tải dữ liệu...</p>
            ) : (
              <table className="users-table">
                <thead>
                  <tr>
                    <th style={{ width: '5%' }}>STT</th>
                    <th style={{ width: '20%' }}>Họ và tên</th>
                    <th style={{ width: '15%' }}>Email</th>
                    <th style={{ width: '15%' }}>Ngày tạo</th>
                    <th style={{ width: '10%' }}>Vai trò</th>
                    <th style={{ width: '15%' }}>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {accountRows.map((account, rowIdx) => (
                    <tr key={account._id}>
                      <td>{rowIdx + 1}</td>
                      <td style={{ fontWeight: 600, color: '#111827' }}>{account.name}</td>
                      <td>{account.email}</td>
                      <td>{formatCreatedDate(account.createdAt)}</td>
                      <td>{renderRoleBadge(account.role)}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="btn-action btn-reset"
                            onClick={() => openEditorForAccount(account._id, account)}
                            title="Chỉnh sửa thông tin người dùng"
                          >
                            Sửa
                          </button>
                          <button
                            className="btn-action btn-delete"
                            onClick={() => removeAccountRow(account._id)}
                            title="Xóa người dùng"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {accountRows.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                        Chưa có người dùng nào được tạo.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default AccountDirectoryPage;
