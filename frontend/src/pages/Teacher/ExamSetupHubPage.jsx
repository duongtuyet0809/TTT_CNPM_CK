import React from 'react';
import { useNavigate } from 'react-router-dom';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import './ExamSetupHubPage.css';

function ExamSetupHubPage() {
  const routerNavigate = useNavigate();

  return (
    <div className="teacher-bg">
      <TeacherSidebarShell />
      <div className="selection-container">
        <div className="selection-header">
          <h1>Tổ chức thi</h1>
          <p>Chọn phương thức bạn muốn sử dụng để tạo đề thi mới.</p>
        </div>

        <div className="selection-grid">
          <div className="selection-card" onClick={() => routerNavigate('/teacher/organize/bank')}>
            <div className="card-icon"></div>
            <h3>Từ Ngân Hàng Câu Hỏi</h3>
            <p>Chọn các câu hỏi có sẵn trong kho dữ liệu của bạn để tạo thành một đề thi nhanh chóng.</p>
            <button className="btn-select">Chọn ngay</button>
          </div>

          <div className="selection-card" onClick={() => routerNavigate('/teacher/import')}>
            <div className="card-icon"></div>
            <h3>Import CSV / Excel</h3>
            <p>Tải lên file CSV (UTF-8) hoặc Excel chứa câu hỏi, xem trước lỗi từng dòng và gắn vào đề thi ngay.</p>
            <button className="btn-select">Bắt đầu</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ExamSetupHubPage;
