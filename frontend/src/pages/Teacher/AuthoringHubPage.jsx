import React from 'react';
import { useNavigate } from 'react-router-dom';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import './AuthoringHubPage.css';

function AuthoringHubPage() {
  const routerNavigate = useNavigate();

  return (
    <div className="teacher-bg">
      <TeacherSidebarShell />
      <div className="selection-container">
        <div className="selection-header">
          <h1>Ngân hàng câu hỏi</h1>
          <p>Thêm, sửa trực tiếp câu hỏi hoặc import hàng loạt từ file CSV / Excel.</p>
        </div>

        <div className="selection-grid">
          <div className="selection-card" onClick={() => routerNavigate('/teacher/create-question')}>
            <div className="card-icon"></div>
            <h3>Thêm &amp; Sửa Câu Hỏi</h3>
            <p>Soạn mới hoặc sửa trực tiếp nội dung, 4 phương án, đáp án đúng, giải thích và công thức LaTeX.</p>
            <button className="btn-select">Mở ngân hàng</button>
          </div>

          <div className="selection-card" onClick={() => routerNavigate('/teacher/import')}>
            <div className="card-icon"></div>
            <h3>Import CSV / Excel</h3>
            <p>Tải lên file CSV (UTF-8) hoặc Excel, kiểm tra lỗi từng dòng và lưu vào ngân hàng câu hỏi.</p>
            <button className="btn-select">Import ngay</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthoringHubPage;
