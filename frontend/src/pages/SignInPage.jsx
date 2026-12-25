import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './SignInPage.css';

function SignInPage() {
  const routerNavigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState('student');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loginApiUrl = 'http://localhost:5001/api/auth/login';

  const submitSignIn = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    const trimmedEmail = emailInput.trim();
    const trimmedPassword = passwordInput.trim();
    if (!trimmedEmail || !trimmedPassword) {
      setErrorMessage('Vui lòng nhập đầy đủ tài khoản và mật khẩu');
      return;
    }

    try {
      const response = await fetch(loginApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: trimmedEmail,
          password: trimmedPassword,
          role: selectedRole
        }),
      });

      const payload = await response.json();

      if (response.ok) {
        localStorage.setItem('token', payload.token);
        localStorage.setItem('currentUser', JSON.stringify(payload.user));

        const targetRole = payload.user?.role || selectedRole;
        if (targetRole === 'teacher') {
          routerNavigate('/teacher');
        } else if (targetRole === 'admin') {
          routerNavigate('/admin');
        } else {
          routerNavigate('/student');
        }
      } else {
        setErrorMessage(payload.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại!');
      }
    } catch {
      setErrorMessage('Không thể kết nối đến Server (Port 5001). Hãy kiểm tra lại backend!');
    }
  };

  return (
    <div className="login-container">
      <div className="auth-split-layout">
        <div className="auth-brand-panel">
          <div className="auth-brand-content">
            <div className="auth-brand-badge">
              <span className="auth-badge-dot" />
              Quizzing Platform
            </div>
            <h2 className="auth-brand-title">
              Nền tảng thi &amp; quản lý lớp học trực tuyến thông minh
            </h2>
            <p className="auth-brand-desc">
              Tổ chức kỳ thi an toàn, chấm điểm tự động theo thời gian thực và hỗ trợ hiển thị công thức toán học LaTeX sắc nét.
            </p>

            <div className="auth-illustration-card" aria-hidden="true">
              <svg viewBox="0 0 360 210" fill="none" xmlns="http://www.w3.org/2000/svg" className="auth-svg">
                <rect x="10" y="12" width="340" height="186" rx="16" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)" />
                <rect x="28" y="32" width="120" height="12" rx="6" fill="rgba(255,255,255,0.28)" />
                <rect x="28" y="54" width="84" height="8" rx="4" fill="rgba(165,180,252,0.4)" />
                <rect x="256" y="28" width="74" height="28" rx="14" fill="#4f46e5" />
                <text x="293" y="46" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">9.5 / 10</text>
                <rect x="28" y="82" width="304" height="44" rx="10" fill="rgba(99,102,241,0.22)" stroke="rgba(129,140,248,0.55)" />
                <circle cx="50" cy="104" r="10" fill="#6366f1" />
                <path d="M46 104l3 3 5-6" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="72" y="96" width="165" height="8" rx="4" fill="rgba(255,255,255,0.75)" />
                <rect x="72" y="110" width="108" height="6" rx="3" fill="rgba(255,255,255,0.35)" />
                <rect x="28" y="138" width="146" height="42" rx="10" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.12)" />
                <rect x="44" y="151" width="60" height="7" rx="3.5" fill="rgba(165,180,252,0.6)" />
                <rect x="44" y="164" width="90" height="6" rx="3" fill="rgba(255,255,255,0.3)" />
                <rect x="186" y="138" width="146" height="42" rx="10" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.12)" />
                <rect x="202" y="151" width="68" height="7" rx="3.5" fill="rgba(52,211,153,0.7)" />
                <rect x="202" y="164" width="84" height="6" rx="3" fill="rgba(255,255,255,0.3)" />
              </svg>
            </div>

            <div className="auth-feature-list">
              <div className="auth-feature-item">
                <span className="auth-feature-check">✓</span>
                <span>Chống gian lận, tự động lưu nháp &amp; đếm ngược chính xác</span>
              </div>
              <div className="auth-feature-item">
                <span className="auth-feature-check">✓</span>
                <span>Import ngân hàng câu hỏi Excel, xuất bảng điểm &amp; đề thi PDF</span>
              </div>
              <div className="auth-feature-item">
                <span className="auth-feature-check">✓</span>
                <span>Phân quyền tách biệt Học sinh, Giáo viên và Quản trị viên</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="login-wrapper">
            <div className="login-header">
              <h1>Chào mừng trở lại</h1>
              <p>Chọn vai trò và đăng nhập để tiếp tục</p>
            </div>

            <div className="role-selector" role="tablist" aria-label="Chọn vai trò đăng nhập">
              <button
                className={`role-btn ${selectedRole === 'student' ? 'active' : ''}`}
                onClick={() => setSelectedRole('student')}
                type="button"
              >
                Học sinh
              </button>
              <button
                className={`role-btn ${selectedRole === 'teacher' ? 'active' : ''}`}
                onClick={() => setSelectedRole('teacher')}
                type="button"
              >
                Giáo viên
              </button>
              <button
                className={`role-btn ${selectedRole === 'admin' ? 'active' : ''}`}
                onClick={() => setSelectedRole('admin')}
                type="button"
              >
                Admin
              </button>
            </div>

            <form className="login-form" onSubmit={submitSignIn} noValidate>
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  placeholder="email@example.com"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Mật khẩu</label>
                <input
                  type="password"
                  id="password"
                  placeholder="••••••••"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                />
              </div>

              {errorMessage && <div className="auth-error-banner">{errorMessage}</div>}

              <button type="submit" className="btn-submit">
                Đăng nhập ({selectedRole})
              </button>
            </form>

            <div className="login-footer">
              <p>Chưa có tài khoản? <Link to="/signup">Đăng ký ngay</Link></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SignInPage;
