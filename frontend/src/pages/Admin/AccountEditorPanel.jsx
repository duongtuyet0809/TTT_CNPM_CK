import React, { useState } from 'react';
import './AccountProvisionPage.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_CODE_PATTERN = /^[a-zA-Z0-9]+$/;

const AccountEditorPanel = ({ user, onSave, onCancel }) => {
  const [roleValue, setRoleValue] = useState(user.role || 'student');
  const [fullNameValue, setFullNameValue] = useState(user.hoTen || user.name || '');
  const [studentCodeValue, setStudentCodeValue] = useState(user.studentCode || '');
  const [emailValue, setEmailValue] = useState(user.email || '');
  const [phoneValue, setPhoneValue] = useState(user.profile?.phoneNumber || '');
  const [passwordValue, setPasswordValue] = useState('');
  const [validationError, setValidationError] = useState('');

  const submitUpdates = (event) => {
    event.preventDefault();
    setValidationError('');

    const trimmedName = fullNameValue.trim();
    const trimmedEmail = emailValue.trim();
    const trimmedCode = studentCodeValue.trim();

    if (!trimmedName) {
      setValidationError('Họ và tên không được để trống.');
      return;
    }

    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setValidationError('Email không đúng định dạng.');
      return;
    }

    if (trimmedCode && !STUDENT_CODE_PATTERN.test(trimmedCode)) {
      setValidationError('Mã sinh viên không được chứa ký tự đặc biệt.');
      return;
    }

    const updateBody = {
      hoTen: trimmedName,
      name: trimmedName,
      studentCode: trimmedCode,
      email: trimmedEmail,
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
        <form onSubmit={submitUpdates} noValidate>
          <div className="form-group">
            <label htmlFor="role">Loại tài khoản</label>
            <select id="role" className="form-select" value={roleValue} onChange={(e) => setRoleValue(e.target.value)}>
              <option value="student">Học sinh</option>
              <option value="teacher">Giáo viên</option>
              <option value="admin">Quản trị viên</option>
            </select>
          </div>
          {roleValue === 'student' && (
            <div className="form-group">
              <label htmlFor="studentCode">Mã sinh viên</label>
              <input
                id="studentCode"
                placeholder="Ví dụ: SV2026001"
                type="text"
                value={studentCodeValue}
                onChange={(e) => setStudentCodeValue(e.target.value)}
              />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="name">Họ và tên</label>
            <input id="name" placeholder="Ví dụ: Nguyễn Văn A" type="text" value={fullNameValue} onChange={(e) => setFullNameValue(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email đăng nhập</label>
            <input id="email" placeholder="user@school.com" type="email" value={emailValue} onChange={(e) => setEmailValue(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="password">Mật khẩu mới</label>
            <input id="password" placeholder="Nhập mật khẩu mới nếu muốn đổi" type="password" value={passwordValue} onChange={(e) => setPasswordValue(e.target.value)} autoComplete="new-password" />
          </div>
          <div className="form-group">
            <label htmlFor="phoneNumber">Số điện thoại</label>
            <input id="phoneNumber" placeholder="Số điện thoại" type="text" value={phoneValue} onChange={(e) => setPhoneValue(e.target.value)} />
          </div>
          {validationError && <div className="message-box error">{validationError}</div>}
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
