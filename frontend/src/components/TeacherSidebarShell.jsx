import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './TeacherSidebarShell.css';

function TeacherSidebarShell() {
  const currentRoute = useLocation();
  const routerNavigate = useNavigate();
  const [accountInfo] = useState(() => {
    const cachedRaw = localStorage.getItem('currentUser');
    return cachedRaw ? JSON.parse(cachedRaw) : { name: 'Giáo viên' };
  });
  const [menuExpanded, setMenuExpanded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const resolveMenuLinkClass = (pathPrefix) => {
    return currentRoute.pathname.startsWith(pathPrefix) ? 'app-sidebar-link active' : 'app-sidebar-link';
  };

  const resolveHeaderTitle = () => {
    if (currentRoute.pathname === '/teacher') return 'Tổng quan giảng dạy';
    if (currentRoute.pathname.startsWith('/teacher/classes') || currentRoute.pathname.startsWith('/teacher/class/')) return 'Quản lý Lớp học';
    if (currentRoute.pathname.startsWith('/teacher/organize')) return 'Tổ chức thi / Dựng đề';
    if (currentRoute.pathname.startsWith('/teacher/import')) return 'Import câu hỏi (CSV / Excel)';
    if (currentRoute.pathname.startsWith('/teacher/create')) return 'Ngân hàng câu hỏi';
    if (currentRoute.pathname.startsWith('/teacher/history')) return 'Lịch sử & Báo cáo điểm';
    if (currentRoute.pathname.startsWith('/teacher/profile-edit')) return 'Hồ sơ cá nhân';
    return 'Cổng Giáo viên';
  };

  const signOutAccount = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn đăng xuất không?')) return;

    try {
      const authToken = localStorage.getItem('token');
      const actorName = accountInfo.name || 'Giáo viên';

      await fetch('http://localhost:5001/api/audit-log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          user: actorName,
          action: 'Đăng xuất',
          detail: `Giáo viên ${actorName} đã đăng xuất khỏi hệ thống.`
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
          <Link to="/teacher" className="app-brand-link" onClick={() => setDrawerOpen(false)}>
            <span className="app-brand-mark" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </span>
            <span>Quizzing</span>
          </Link>
          <span className="app-role-pill teacher">Teacher</span>
        </div>

        <nav className="app-sidebar-nav">
          <div className="app-nav-section-label">Quản lý giảng dạy</div>
          <ul className="app-sidebar-menu">
            <li>
              <Link to="/teacher" className={currentRoute.pathname === '/teacher' ? 'app-sidebar-link active' : 'app-sidebar-link'} onClick={() => setDrawerOpen(false)}>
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
              <Link to="/teacher/classes" className={(currentRoute.pathname.startsWith('/teacher/classes') || currentRoute.pathname.startsWith('/teacher/class/')) ? 'app-sidebar-link active' : 'app-sidebar-link'} onClick={() => setDrawerOpen(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>Quản lý Lớp học</span>
              </Link>
            </li>
            <li>
              <Link
                to="/teacher/create-question"
                className={
                  currentRoute.pathname.startsWith('/teacher/create') ||
                  currentRoute.pathname.startsWith('/teacher/import')
                    ? 'app-sidebar-link active'
                    : 'app-sidebar-link'
                }
                onClick={() => setDrawerOpen(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <ellipse cx="12" cy="5" rx="9" ry="3" />
                  <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
                  <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
                </svg>
                <span>Ngân hàng câu hỏi</span>
              </Link>
            </li>
            <li>
              <Link to="/teacher/organize" className={resolveMenuLinkClass('/teacher/organize')} onClick={() => setDrawerOpen(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
                <span>Tổ chức thi / Dựng đề</span>
              </Link>
            </li>
            <li>
              <Link to="/teacher/history" className={currentRoute.pathname === '/teacher/history' ? 'app-sidebar-link active' : 'app-sidebar-link'} onClick={() => setDrawerOpen(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
                <span>Lịch sử &amp; Báo cáo điểm</span>
              </Link>
            </li>
          </ul>
        </nav>

        <div className="app-sidebar-footer">
          <div className="app-sidebar-user">
            <div className="app-sidebar-avatar">
              {accountInfo.name ? accountInfo.name.charAt(0).toUpperCase() : 'G'}
            </div>
            <div className="app-sidebar-user-meta">
              <span className="app-sidebar-user-name">{accountInfo.name}</span>
              <span className="app-sidebar-user-role">Giáo viên</span>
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
            <span className="app-topbar-breadcrumb">Cổng Giáo viên</span>
            <span className="app-topbar-title">{resolveHeaderTitle()}</span>
          </div>
        </div>

        <div
          className="app-topbar-profile"
          onClick={() => setMenuExpanded(!menuExpanded)}
        >
          <div className="profile-info">
            <span className="profile-role">Giáo viên</span>
            <span className="profile-name">{accountInfo.name}</span>
          </div>
          <div className="profile-avatar">
            {accountInfo.name ? accountInfo.name.charAt(0).toUpperCase() : 'G'}
          </div>

          {menuExpanded && (
            <div className="dropdown-menu">
              <div className="dropdown-item" onClick={() => routerNavigate('/teacher/profile-edit')}>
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

export default TeacherSidebarShell;
