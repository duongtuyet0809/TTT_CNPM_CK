import React from 'react';
import { Link } from 'react-router-dom';
import './LandingPage.css';

function LandingPage() {
  return (
    <div className="home-container">
      <div className="hero-wrapper">
        <div className="hero-text">
          <span className="brand-tag">Quizzing Platform</span>
          <h1>
            Một cách hiệu quả để <br /> <span>ôn luyện trắc nghiệm</span>
          </h1>
          <p>
            Nền tảng học tập trực tuyến hiện đại dành cho học sinh và giáo viên.
            Cung cấp kho tàng câu hỏi đa dạng, giúp bạn làm chủ kiến thức và đạt điểm cao trong các kỳ thi.
          </p>

          <div className="hero-actions">
            <Link to="/student" className="cta-button">
              Tham gia ngay
            </Link>
            <Link to="/features" className="cta-secondary">
              Khám phá tính năng
            </Link>
          </div>

          <div className="feature-tags">
            <div className="tag-row">
              <span className="tag">Cung cấp tài nguyên học sinh</span>
              <span className="tag">Khai thác học liệu</span>
              <span className="tag">Giao bài tập</span>
            </div>
            <div className="tag-row">
              <span className="tag">Thi trực tuyến</span>
              <span className="tag">Lớp học trực tuyến</span>
              <span className="tag">Tạo nhiệm vụ học tập</span>
            </div>
          </div>
        </div>

        <div className="hero-image">
          <div className="hero-showcase-card">
            <div className="showcase-header">
              <span className="showcase-dot red" />
              <span className="showcase-dot yellow" />
              <span className="showcase-dot green" />
              <span className="showcase-label">Đang diễn ra • Toán 12</span>
            </div>
            <div className="showcase-body">
              <div className="showcase-question-pill">Câu 12 / 40</div>
              <h3>Tính nguyên hàm của hàm số f(x) = 3x² + 2x</h3>
              <div className="showcase-options">
                <div className="showcase-option selected">
                  <span className="opt-badge">A</span>
                  <span>F(x) = x³ + x² + C</span>
                </div>
                <div className="showcase-option">
                  <span className="opt-badge">B</span>
                  <span>F(x) = 6x + 2 + C</span>
                </div>
                <div className="showcase-option">
                  <span className="opt-badge">C</span>
                  <span>F(x) = x³ + 2x² + C</span>
                </div>
              </div>
            </div>
            <div className="showcase-footer">
              <div className="showcase-stat">
                <span>Thời gian còn lại</span>
                <strong>38:45</strong>
              </div>
              <div className="showcase-pill-btn">Nộp bài</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LandingPage;
