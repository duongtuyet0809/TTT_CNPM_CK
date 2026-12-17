import React, { useState, useEffect } from 'react';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import AdminQuickModules from './AdminQuickModules';
import './AdminOverviewPage.css';

function AdminOverviewPage() {
  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    totalTeachers: 0,
    totalStudents: 0,
    totalExams: 0
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSystemMetrics = async () => {
      try {
        const res = await fetch('http://localhost:5001/api/admin/stats');
        if (!res.ok) throw new Error('Không thể lấy dữ liệu');
        const payload = await res.json();
        setMetrics(payload);
      } catch (err) {
        console.error('Lỗi Dashboard:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadSystemMetrics();
    const pollingTimer = setInterval(loadSystemMetrics, 30000);
    return () => clearInterval(pollingTimer);
  }, []);

  return (
    <div className="admin-bg">
      <AdminSidebarShell />
      <div className="admin-container">
        <div className="admin-header-bento">
          <div>
            <span className="bento-eyebrow">Admin Control Center</span>
            <h1>Hệ thống quản trị</h1>
            <p>Dữ liệu được cập nhật tự động sau mỗi 30 giây</p>
          </div>
          <div className="admin-live-indicator">
            <span className="live-dot" />
            <span>Trực tuyến</span>
          </div>
        </div>

        <div className="admin-stats-grid">
          <div className="admin-stat-card featured">
            <h3>Tổng người dùng</h3>
            <p className="admin-stat-number">{isLoading ? '...' : metrics.totalUsers}</p>
            <span className="admin-stat-hint">Tài khoản đang hoạt động</span>
          </div>
          <div className="admin-stat-card">
            <h3>Giáo viên</h3>
            <p className="admin-stat-number text-purple">{isLoading ? '...' : metrics.totalTeachers}</p>
            <span className="admin-stat-hint">Quản lý lớp &amp; ra đề</span>
          </div>
          <div className="admin-stat-card">
            <h3>Học sinh</h3>
            <p className="admin-stat-number text-blue">{isLoading ? '...' : metrics.totalStudents}</p>
            <span className="admin-stat-hint">Tham gia lớp &amp; làm bài</span>
          </div>
          <div className="admin-stat-card">
            <h3>Bài thi đã tạo</h3>
            <p className="admin-stat-number">{isLoading ? '...' : metrics.totalExams}</p>
            <span className="admin-stat-hint">Tổng đề thi toàn hệ thống</span>
          </div>
        </div>

        <AdminQuickModules />
      </div>
    </div>
  );
}

export default AdminOverviewPage;
