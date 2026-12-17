import React, { useState } from 'react';
import './AccountProvisionPage.css';

const AccountEditorPanel = ({ user, onSave, onCancel }) => {
  const [roleValue, setRoleValue] = useState(user.role || 'student');
  const [fullNameValue, setFullNameValue] = useState(user.name || '');
  const [emailValue, setEmailValue] = useState(user.email || '');
  const [phoneValue, setPhoneValue] = useState(user.profile?.phoneNumber || '');
  const [passwordValue, setPasswordValue] = useState('');

  const submitUpdates = (event) => {
    event.preventDefault();
    const updateBody = {
      name: fullNameValue,
      email: emailValue,
      role: roleValue,
      profile: {
        phoneNumber: phoneValue
      }
    };
    if (passwordValue) {
      updateBody.password = passwordValue;
    }
    onSave(user._id, updateBody);
  };

  return (
    <div className="create-user-container">
      <div className="form-card">
        <h2>Chỉnh sửa tài khoản</h2>
        <p>Cập nhật thông tin bên dưới cho Giáo viên hoặc Học sinh.</p>
        <form onSubmit={submitUpdates}>
          <div className="form-group">
            <label htmlFor="role">Loại tài khoản</label>
            <select id="role" className="form-select" value={roleValue} onChange={(e) => setRoleValue(e.target.value)}>
              <option value="student">Học sinh</option>
              <option value="teacher">Giáo viên</option>
              <option value="admin">Quản trị viên</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="name">Họ và tên</label>
            <input id="name" required placeholder="Ví dụ: Nguyễn Văn A" type="text" value={fullNameValue} onChange={(e) => setFullNameValue(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email đăng nhập</label>
            <input id="email" required placeholder="user@school.com" type="email" value={emailValue} onChange={(e) => setEmailValue(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="password">Mật khẩu mới</label>
            <input id="password" placeholder="Nhập mật khẩu mới nếu muốn đổi" type="password" value={passwordValue} onChange={(e) => setPasswordValue(e.target.value)} autoComplete="new-password" />
          </div>
          <div className="form-group">
            <label htmlFor="phoneNumber">Số điện thoại</label>
            <input id="phoneNumber" placeholder="Số điện thoại" type="text" value={phoneValue} onChange={(e) => setPhoneValue(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
            <button type="submit" className="btn-create" style={{ flex: 1 }}>Lưu thay đổi</button>
            <button type="button" className="btn-create" style={{ flex: 1, backgroundColor: '#eee', color: '#333' }} onClick={onCancel}>Hủy</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AccountEditorPanel;
