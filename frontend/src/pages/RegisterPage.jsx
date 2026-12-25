import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './RegisterPage.css';

function RegisterPage() {
  const routerNavigate = useNavigate();
  const [registrationFields, setRegistrationFields] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [errorMessage, setErrorMessage] = useState('');

  const updateField = (event) => {
    setRegistrationFields({
      ...registrationFields,
      [event.target.id]: event.target.value
    });
  };

  const submitRegistration = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    if (registrationFields.password !== registrationFields.confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp!');
      return;
    }

    try {
      const response = await fetch('http://localhost:5001/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hoTen: registrationFields.name,
          username: registrationFields.name,
          email: registrationFields.email,
          password: registrationFields.password,
          role: 'student'
        }),
      });

      const payload = await response.json();

      if (response.ok) {
        alert('Đăng ký thành công! Vui lòng đăng nhập.');
        routerNavigate('/login');
      } else {
        setErrorMessage(payload.message || 'Đăng ký thất bại');
      }
    } catch {
      setErrorMessage('Lỗi kết nối server');
    }
  };

  return (
    <div className="signup-container">
      <div className="auth-split-layout">
        <div className="auth-brand-panel">
          <div className="auth-brand-content">
            <div className="auth-brand-badge">
              <span className="auth-badge-dot" />
              Bắt đầu cùng Quizzing
            </div>
            <h2 className="auth-brand-title">
              Mở khóa kho đề thi và theo dõi tiến độ học tập
            </h2>
            <p className="auth-brand-desc">
              Tham gia lớp học bằng mã mời 6 ký tự, luyện tập với hệ thống câu hỏi chuẩn hóa và xem lại đáp án chi tiết sau mỗi bài thi.
            </p>

            <div className="auth-illustration-card" aria-hidden="true">
              <svg viewBox="0 0 360 190" fill="none" xmlns="http://www.w3.org/2000/svg" className="auth-svg">
                <rect x="12" y="12" width="336" height="166" rx="16" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)" />
                <rect x="30" y="32" width="90" height="24" rx="12" fill="rgba(99,102,241,0.35)" stroke="rgba(165,180,252,0.5)" />
                <text x="75" y="48" textAnchor="middle" fill="#e0e7ff" fontSize="11" fontWeight="700">Lớp 12A1</text>
                <rect x="30" y="72" width="300" height="10" rx="5" fill="rgba(255,255,255,0.65)" />
                <rect x="30" y="92" width="220" height="8" rx="4" fill="rgba(255,255,255,0.3)" />
                <rect x="30" y="118" width="92" height="40" rx="10" fill="rgba(255,255,255,0.08)" />
                <rect x="134" y="118" width="92" height="40" rx="10" fill="rgba(52,211,153,0.22)" stroke="rgba(52,211,153,0.55)" />
                <rect x="238" y="118" width="92" height="40" rx="10" fill="rgba(255,255,255,0.08)" />
                <text x="76" y="143" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="700">24 Đề</text>
                <text x="180" y="143" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="700">92% Đạt</text>
                <text x="284" y="143" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="700">LaTeX</text>
              </svg>
            </div>

            <div className="auth-feature-list">
              <div className="auth-feature-item">
                <span className="auth-feature-check">✓</span>
                <span>Tham gia lớp học nhanh chóng chỉ với 1 mã lớp</span>
              </div>
              <div className="auth-feature-item">
                <span className="auth-feature-check">✓</span>
                <span>Lưu lịch sử thi và xem lại lời giải từng câu</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="signup-wrapper">
            <div className="signup-header">
              <h1>Tạo tài khoản học sinh</h1>
              <p>Bắt đầu hành trình học tập của bạn</p>
            </div>

            <div className="signup-role-pills" aria-label="Vai trò đăng ký">
              <span className="signup-role-pill active">Học sinh</span>
              <span className="signup-role-pill disabled" title="Tài khoản Giáo viên do Admin cấp">Giáo viên (Admin cấp)</span>
            </div>

            <form className="signup-form" onSubmit={submitRegistration}>
              <div className="form-group">
                <label htmlFor="name">Họ và tên</label>
                <input
                  type="text"
                  id="name"
                  placeholder="Nguyễn Văn A"
                  required
                  value={registrationFields.name}
                  onChange={updateField}
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  placeholder="nhapemail@example.com"
                  required
                  value={registrationFields.email}
                  onChange={updateField}
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Mật khẩu</label>
                <input
                  type="password"
                  id="password"
                  placeholder="••••••••"
                  required
                  value={registrationFields.password}
                  onChange={updateField}
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Xác nhận mật khẩu</label>
                <input
                  type="password"
                  id="confirmPassword"
                  placeholder="••••••••"
                  required
                  value={registrationFields.confirmPassword}
                  onChange={updateField}
                />
              </div>

              {errorMessage && <div className="auth-error-banner">{errorMessage}</div>}

              <button type="submit" className="btn-submit">Đăng ký</button>
            </form>

            <div className="signup-footer">
              <p>Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
