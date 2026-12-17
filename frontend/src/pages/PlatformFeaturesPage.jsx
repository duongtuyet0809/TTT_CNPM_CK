import React from 'react';
import { Link } from 'react-router-dom';
import './PlatformFeaturesPage.css';

function PlatformFeaturesPage() {
  return (
    <div className="features-container">
      <section className="features-header">
        <span className="brand-tag">Khám phá sức mạnh của Quizzing</span>
        <h1>Mọi công cụ bạn cần để <br /> dạy và học hiệu quả</h1>
        <p>Từ việc tạo bài kiểm tra nhanh đến phân tích kết quả chi tiết, Quizzing giúp đơn giản hóa mọi quy trình.</p>
      </section>

      <section className="features-bento-grid">
        <div className="feature-bento-card featured">
          <div className="feature-icon-badge indigo">01</div>
          <h2>Tạo bài thi trong nháy mắt</h2>
          <p>
            Không cần tốn hàng giờ soạn đề. Với kho ngân hàng câu hỏi phong phú và công cụ
            soạn thảo thông minh hỗ trợ LaTeX, bạn có thể tạo bài kiểm tra trắc nghiệm chỉ trong vài phút.
          </p>
          <ul className="feature-list">
            <li>Hỗ trợ nhập hàng loạt từ File Excel</li>
            <li>Trộn ngẫu nhiên câu hỏi và đáp án tự động</li>
            <li>Phân phối đề thi theo từng lớp học cụ thể</li>
          </ul>
        </div>

        <div className="feature-bento-card">
          <div className="feature-icon-badge teal">02</div>
          <h2>Phòng thi an toàn &amp; tập trung</h2>
          <p>
            Giao diện làm bài trực quan với bộ đếm ngược chính xác, tự động lưu nháp khi mất kết nối và cảnh báo chuyển tab.
          </p>
          <ul className="feature-list">
            <li>Auto-save tiến trình làm bài liên tục</li>
            <li>Bảng điều hướng câu hỏi trực quan</li>
          </ul>
        </div>

        <div className="feature-bento-card">
          <div className="feature-icon-badge amber">03</div>
          <h2>Báo cáo kết quả chi tiết</h2>
          <p>
            Hiểu rõ năng lực học sinh qua từng con số. Hệ thống tự động chấm điểm và
            phân tích kết quả ngay sau khi nộp bài.
          </p>
          <ul className="feature-list">
            <li>Xem lại chi tiết câu đúng/sai kèm giải thích</li>
            <li>Lưu trữ lịch sử làm bài đầy đủ</li>
            <li>Xuất bảng điểm Excel &amp; đề thi PDF chuẩn in ấn</li>
          </ul>
        </div>
      </section>

      <div className="features-cta-bar">
        <div>
          <h3>Sẵn sàng trải nghiệm nền tảng?</h3>
          <p>Đăng nhập hoặc tạo tài khoản học sinh để bắt đầu ngay hôm nay.</p>
        </div>
        <div className="features-cta-actions">
          <Link to="/login" className="cta-secondary">Đăng nhập</Link>
          <Link to="/signup" className="cta-button">Đăng ký miễn phí</Link>
        </div>
      </div>
    </div>
  );
}

export default PlatformFeaturesPage;
