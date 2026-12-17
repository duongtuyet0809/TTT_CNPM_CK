import React from 'react';
import { Navigate } from 'react-router-dom';

const RoleAccessGuard = ({ children, allowedRole }) => {
  const cachedAccountRaw = localStorage.getItem('currentUser');
  const currentAccount = cachedAccountRaw ? JSON.parse(cachedAccountRaw) : null;

  if (!currentAccount) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && currentAccount.role !== allowedRole) {
    alert('Bạn không có quyền truy cập trang này!');

    if (currentAccount.role === 'admin') return <Navigate to="/admin" replace />;
    if (currentAccount.role === 'teacher') return <Navigate to="/teacher" replace />;
    return <Navigate to="/student" replace />;
  }

  return children;
};

export default RoleAccessGuard;
