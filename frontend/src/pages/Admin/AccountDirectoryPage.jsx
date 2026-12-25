import React, { useEffect, useState, useMemo } from 'react';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import AccountEditorPanel from './AccountEditorPanel';
import './AccountDirectoryPage.css';

function AccountDirectoryPage() {
  const [accountRows, setAccountRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeEditAccount, setActiveEditAccount] = useState(null);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [actionNotice, setActionNotice] = useState('');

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

  const filteredAccounts = useMemo(() => {
    if (!activeSearch) return accountRows;
    const keyword = activeSearch.toLowerCase();
    return accountRows.filter((account) => {
      const nameText = (account.hoTen || account.name || '').toLowerCase();
      const emailText = (account.email || '').toLowerCase();
      const codeText = (account.studentCode || '').toLowerCase();
      return nameText.includes(keyword) || emailText.includes(keyword) || codeText.includes(keyword);
    });
  }, [accountRows, activeSearch]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) {
      setActionNotice('Vui lòng nhập từ khóa tìm kiếm (họ tên, email hoặc mã SV).');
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
      if (selectedAccountId === accountId) setSelectedAccountId('');
      setActionNotice('');
    } catch (err) {
      console.error(err);
      alert('Không thể xóa người dùng');
    }
  };

  const openEditorForAccount = (accountId, accountRecord) => {
    setActionNotice('');
    setActiveEditAccount({ ...accountRecord, _id: accountId });
  };

  const handleEditSelected = () => {
    if (!selectedAccountId) {
      setActionNotice('Vui lòng chọn sinh viên / tài khoản cần sửa trước khi thao tác.');
      return;
    }
    const targetAccount = accountRows.find((item) => item._id === selectedAccountId);
    if (!targetAccount) {
      setActionNotice('Không tìm thấy tài khoản đã chọn.');
      return;
    }
    openEditorForAccount(targetAccount._id, targetAccount);
  };

  const handleDeleteSelected = () => {
    if (!selectedAccountId) {
      setActionNotice('Vui lòng chọn sinh viên / tài khoản cần xóa trước khi thao tác.');
      return;
    }
    removeAccountRow(selectedAccountId);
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
      alert(err.message || 'Không thể cập nhật người dùng');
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
              <h2 style={{ margin: 0 }}>Danh sách người dùng</h2>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" className="btn-action btn-reset" onClick={handleEditSelected}>
                  Sửa tài khoản đã chọn
                </button>
                <button type="button" className="btn-action btn-delete" onClick={handleDeleteSelected}>
                  Xóa tài khoản đã chọn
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
                placeholder="Tìm theo họ tên, email hoặc mã sinh viên..."
                style={{
                  flex: 1,
                  minWidth: '240px',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px'
                }}
              />
              <button type="submit" className="btn-action btn-reset" style={{ padding: '9px 16px' }}>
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
              <p style={{ textAlign: 'center', color: '#6b7280' }}>Đang tải dữ liệu...</p>
            ) : (
              <table className="users-table">
                <thead>
                  <tr>
                    <th style={{ width: '5%' }}>Chọn</th>
                    <th style={{ width: '5%' }}>STT</th>
                    <th style={{ width: '13%' }}>Mã SV</th>
                    <th style={{ width: '20%' }}>Họ và tên</th>
                    <th style={{ width: '20%' }}>Email</th>
                    <th style={{ width: '12%' }}>Ngày tạo</th>
                    <th style={{ width: '10%' }}>Vai trò</th>
                    <th style={{ width: '15%' }}>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAccounts.map((account, rowIdx) => {
                    const isSelected = selectedAccountId === account._id;
                    return (
                      <tr
                        key={account._id}
                        onClick={() => {
                          setSelectedAccountId(account._id);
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
                            name="selectedAccount"
                            checked={isSelected}
                            onChange={() => {
                              setSelectedAccountId(account._id);
                              setActionNotice('');
                            }}
                          />
                        </td>
                        <td>{rowIdx + 1}</td>
                        <td>{account.studentCode || '---'}</td>
                        <td style={{ fontWeight: 600, color: '#111827' }}>{account.hoTen || account.name}</td>
                        <td>{account.email}</td>
                        <td>{formatCreatedDate(account.createdAt)}</td>
                        <td>{renderRoleBadge(account.role)}</td>
                        <td onClick={(e) => e.stopPropagation()}>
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
                    );
                  })}
                  {filteredAccounts.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                        {activeSearch ? 'Không tìm thấy tài khoản phù hợp với từ khóa.' : 'Chưa có người dùng nào được tạo.'}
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
