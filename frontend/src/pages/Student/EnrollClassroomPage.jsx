import React, { useState } from 'react';
import axios from 'axios';
import StudentSidebarShell from '../../components/StudentSidebarShell';
import './EnrollClassroomPage.css';

function EnrollClassroomPage() {
  const [classCodeInput, setClassCodeInput] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState('');

  const submitClassEnrollment = async (event) => {
    event.preventDefault();
    try {
      const authToken = localStorage.getItem('token');
      const res = await axios.post(
        'http://localhost:5001/api/classes/join',
        { joinCode: classCodeInput.toUpperCase() },
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      setFeedbackBanner(`✅ ${res.data.message}: ${res.data.className}`);
      setClassCodeInput('');
    } catch (err) {
      setFeedbackBanner(`❌ ${err.response?.data?.message || 'Lỗi tham gia lớp'}`);
    }
  };

  return (
    <div className="join-class-container">
      <StudentSidebarShell />
      <div className="join-card">
        <h2>Gia nhập lớp học</h2>
        <p>Nhập mã lớp gồm 6 ký tự để bắt đầu tham gia các bài kiểm tra.</p>

        <form onSubmit={submitClassEnrollment}>
          <input
            className="join-input"
            type="text"
            maxLength="6"
            placeholder="MÃ LỚP (VD: AB1234)"
            value={classCodeInput}
            onChange={(e) => setClassCodeInput(e.target.value)}
          />
          <button type="submit" className="join-button">
            XÁC NHẬN THAM GIA
          </button>
        </form>

        {feedbackBanner && (
          <div className={`message-box ${feedbackBanner.includes('✅') ? 'message-success' : 'message-error'}`}>
            {feedbackBanner}
          </div>
        )}
      </div>
    </div>
  );
}

export default EnrollClassroomPage;
