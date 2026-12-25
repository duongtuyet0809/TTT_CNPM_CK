import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StudentSidebarShell from '../components/StudentSidebarShell';
import TeacherSidebarShell from '../components/TeacherSidebarShell';
import './AccountSettingsPage.css';

function AccountSettingsPage() {
  const routerNavigate = useNavigate();
  const [accountRole, setAccountRole] = useState(() => {
    const cached = localStorage.getItem('currentUser');
    if (!cached) return 'student';
    const parsed = JSON.parse(cached);
    return parsed.role || parsed.user?.role || 'student';
  });
  const [displayName, setDisplayName] = useState(() => {
    const cached = localStorage.getItem('currentUser');
    if (!cached) return '';
    const parsed = JSON.parse(cached);
    return parsed.hoTen || parsed.name || '';
  });
  const [emailAddress, setEmailAddress] = useState(() => {
    const cached = localStorage.getItem('currentUser');
    if (!cached) return '';
    const parsed = JSON.parse(cached);
    return parsed.email || parsed.user?.email || '';
  });
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [passwordMismatchMsg, setPasswordMismatchMsg] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadProfileDetails = async () => {
      const authToken = localStorage.getItem('token');
      if (!authToken) {
        setIsLoading(false);
        return;
      }
      try {
        const res = await fetch('/api/profile/me', {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        if (!res.ok) throw new Error('No profile');
        const profilePayload = await res.json();
        setPhoneInput(profilePayload.phoneNumber || '');
        if (profilePayload.user) {
          setAccountRole((prev) => profilePayload.user.role || prev);
          setDisplayName((prev) => profilePayload.user.hoTen || profilePayload.user.name || prev);
          setEmailAddress((prev) => profilePayload.user.email || prev);
        }
      } catch {
        // Bỏ qua nếu chưa có hồ sơ mở rộng
      } finally {
        setIsLoading(false);
      }
    };

    loadProfileDetails();
  }, []);

  const submitProfileChanges = async (event) => {
    event.preventDefault();
    const authToken = localStorage.getItem('token');
    if (!authToken) return alert('Bạn cần đăng nhập để lưu.');

    if (newPassword && newPassword.trim() !== '' && repeatPassword !== newPassword) {
      setPasswordMismatchMsg('Mật khẩu không khớp');
      return;
    }

    const updatePayload = {
      hoTen: displayName,
      name: displayName,
      phoneNumber: phoneInput
    };

    if (newPassword && newPassword.trim() !== '') {
      updatePayload.password = newPassword;
    }

    try {
      const res = await fetch('/api/profile/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify(updatePayload)
      });
      const responseData = await res.json();
      if (!res.ok) throw new Error(responseData.message || 'Lỗi khi lưu');

      const cachedRaw = localStorage.getItem('currentUser');
      const parsedUser = cachedRaw ? JSON.parse(cachedRaw) : {};
      const syncedUser = { ...parsedUser, hoTen: displayName, name: displayName, profile: responseData.profile };
      localStorage.setItem('currentUser', JSON.stringify(syncedUser));

      setNewPassword('');
      setRepeatPassword('');
      setPasswordMismatchMsg('');

      alert('Cập nhật hồ sơ thành công');
      routerNavigate(-1);
    } catch (err) {
      console.error('Save profile failed', err);
      alert('Lưu không thành công');
    }
  };

  if (isLoading) return <div style={{ padding: 40, textAlign: 'center' }}>Đang tải ...</div>;

  return (
    <div className="admin-bg">
      {accountRole === 'teacher' ? <TeacherSidebarShell /> : <StudentSidebarShell />}

      <div className="admin-container">
        <div className="create-user-container">
          <div className="form-card">
            <h2>Chỉnh sửa tài khoản</h2>
            <form onSubmit={submitProfileChanges}>
              <div className="form-group">
                <label htmlFor="name">Họ và tên</label>
                <input id="name" required placeholder="Ví dụ: Nguyễn Văn A" type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </div>

              <div className="form-group">
                <label htmlFor="email">Email đăng nhập</label>
                <input id="email" required placeholder="user@school.com" type="email" value={emailAddress} disabled />
              </div>

              <div className="form-group">
                <label htmlFor="password">Mật khẩu mới</label>
                <input id="password" placeholder="Nhập mật khẩu mới nếu muốn đổi" autoComplete="new-password" type="password" value={newPassword} onChange={(e) => { setNewPassword(e.target.value); if (passwordMismatchMsg) setPasswordMismatchMsg(''); }} />
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Nhập mật khẩu lại</label>
                <input id="confirmPassword" placeholder="Nhập lại mật khẩu" autoComplete="new-password" type="password" value={repeatPassword} onChange={(e) => { setRepeatPassword(e.target.value); if (passwordMismatchMsg) setPasswordMismatchMsg(''); }} />
                {passwordMismatchMsg && <p className="form-error">{passwordMismatchMsg}</p>}
              </div>

              <div className="form-group">
                <label htmlFor="phoneNumber">Số điện thoại</label>
                <input id="phoneNumber" placeholder="Số điện thoại" type="text" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} />
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
                <button type="submit" className="btn-create" style={{ flex: '1 1 0%' }}>Lưu thay đổi</button>
                <button type="button" className="btn-create" style={{ flex: '1 1 0%', backgroundColor: '#eeeeee', color: '#333' }} onClick={() => routerNavigate(-1)}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AccountSettingsPage;
