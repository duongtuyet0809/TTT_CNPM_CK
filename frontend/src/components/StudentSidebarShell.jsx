import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './StudentSidebarShell.css';

function StudentSidebarShell() {
  const currentRoute = useLocation();
  const routerNavigate = useNavigate();
  const [accountInfo] = useState(() => {
    const cachedRaw = localStorage.getItem('currentUser');
    return cachedRaw ? JSON.parse(cachedRaw) : { name: 'Học sinh' };
  });
  const [menuExpanded, setMenuExpanded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const resolveMenuLinkClass = (targetPath) => {
    return currentRoute.pathname === targetPath ? 'app-sidebar-link active' : 'app-sidebar-link';
  };

  const resolveHeaderTitle = () => {
    if (currentRoute.pathname === '/student') return 'Tổng quan học tập';
    if (currentRoute.pathname.startsWith('/student/join-class')) return 'Tham gia lớp học';
    if (currentRoute.pathname.startsWith('/student/join')) return 'Danh sách kỳ thi';
    if (currentRoute.pathname.startsWith('/student/exam-detail')) return 'Hướng dẫn làm bài';
    if (currentRoute.pathname.startsWith('/student/history')) return 'Lịch sử bài thi';
    if (currentRoute.pathname.startsWith('/student/profile-edit')) return 'Hồ sơ cá nhân';
    return 'Cổng Học sinh';
  };

  const signOutAccount = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn đăng xuất không?')) return;

    try {
      const authToken = localStorage.getItem('token');
      const actorName = accountInfo.name || 'Học sinh';

      await fetch('http://localhost:5001/api/audit-log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          user: actorName,
          action: 'Đăng xuất',
          detail: `Học sinh ${actorName} đã đăng xuất khỏi hệ thống.`
        })
      });
    } catch (err) {
      console.error('Lỗi ghi nhận log đăng xuất:', err);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('currentUser');
      routerNavigate('/login');
    }
  };

  return (
    <>
      <div
        className={`app-sidebar-backdrop ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      <aside className={`app-sidebar ${drawerOpen ? 'open' : ''}`}>
        <div className="app-sidebar-brand">
          <Link to="/student" className="app-brand-link" onClick={() => setDrawerOpen(false)}>
            <span className="app-brand-mark" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </span>
            <span>Quizzing</span>
          </Link>
          <span className="app-role-pill">Student</span>
        </div>

        <nav className="app-sidebar-nav">
          <div className="app-nav-section-label">Không gian học tập</div>
          <ul className="app-sidebar-menu">
            <li>
              <Link to="/student" className={resolveMenuLinkClass('/student')} onClick={() => setDrawerOpen(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                </svg>
                <span>Tổng quan</span>
              </Link>
            </li>
            <li>
              <Link to="/student/join-class" className={resolveMenuLinkClass('/student/join-class')} onClick={() => setDrawerOpen(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
                <span>Tham gia lớp học</span>
              </Link>
            </li>
            <li>
              <Link to="/student/join" className={resolveMenuLinkClass('/student/join')} onClick={() => setDrawerOpen(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 11l3 3L22 4" />
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
                <span>Tham gia thi</span>
              </Link>
            </li>
            <li>
              <Link to="/student/history" className={resolveMenuLinkClass('/student/history')} onClick={() => setDrawerOpen(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>Lịch sử bài thi</span>
              </Link>
            </li>
          </ul>
        </nav>

        <div className="app-sidebar-footer">
          <div className="app-sidebar-user">
            <div className="app-sidebar-avatar">
              {accountInfo.name ? accountInfo.name.charAt(0).toUpperCase() : 'H'}
            </div>
            <div className="app-sidebar-user-meta">
              <span className="app-sidebar-user-name">{accountInfo.name}</span>
              <span className="app-sidebar-user-role">Học sinh</span>
            </div>
          </div>
          <button type="button" className="app-sidebar-logout" onClick={signOutAccount}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <header className="app-topbar">
        <div className="app-topbar-left">
          <button
            type="button"
            className="app-mobile-menu-btn"
            onClick={() => setDrawerOpen(!drawerOpen)}
            aria-label="Mở menu điều hướng"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="app-topbar-title-group">
            <span className="app-topbar-breadcrumb">Cổng Học sinh</span>
            <span className="app-topbar-title">{resolveHeaderTitle()}</span>
          </div>
        </div>

        <div
          className="app-topbar-profile"
          onClick={() => setMenuExpanded(!menuExpanded)}
        >
          <div className="profile-info">
            <span className="profile-role">Học sinh</span>
            <span className="profile-name">{accountInfo.name}</span>
          </div>
          <div className="profile-avatar">
            {accountInfo.name ? accountInfo.name.charAt(0).toUpperCase() : 'H'}
          </div>

          {menuExpanded && (
            <div className="dropdown-menu">
              <div className="dropdown-item" onClick={() => routerNavigate('/student/profile-edit')}>
                Chỉnh sửa thông tin
              </div>
              <div className="dropdown-item danger" onClick={signOutAccount}>
                Đăng xuất
              </div>
            </div>
          )}
        </div>
      </header>
    </>
  );
}

export default StudentSidebarShell;
