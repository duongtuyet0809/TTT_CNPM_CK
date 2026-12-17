import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './PublicHeader.css';

function PublicHeader() {
  const routerNavigate = useNavigate();
  const currentRoute = useLocation();

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-logo">
          <Link to="/" className="navbar-brand-link">
            <span className="navbar-brand-mark" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </span>
            <span>Quizzing</span>
          </Link>
        </div>

        <ul className="navbar-menu">
          <li>
            <Link to="/" className={`nav-link ${currentRoute.pathname === '/' ? 'active' : ''}`}>
              Giới thiệu
            </Link>
          </li>
          <li>
            <Link to="/features" className={`nav-link ${currentRoute.pathname === '/features' ? 'active' : ''}`}>
              Tính năng
            </Link>
          </li>
        </ul>

        <div className="navbar-buttons">
          <button className="btn-login" onClick={() => routerNavigate('/login')}>
            Đăng nhập
          </button>
          <button className="btn-signup" onClick={() => routerNavigate('/signup')}>
            Đăng ký
          </button>
        </div>
      </div>
    </nav>
  );
}

export default PublicHeader;
