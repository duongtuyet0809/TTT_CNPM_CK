import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import * as XLSX from 'xlsx';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import './ClassroomRosterPage.css';

const ClassroomRosterPage = () => {
  const { id } = useParams();
  const [classroomDoc, setClassroomDoc] = useState(null);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [studentEmailInput, setStudentEmailInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadClassroomRoster = useCallback(async () => {
    try {
      const authToken = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:5001/api/classes/${id}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      setClassroomDoc(res.data);
      setEnrolledStudents(res.data.students || []);
      setIsLoading(false);
    } catch (err) {
      console.error(err);
      alert('Không thể tải thông tin lớp học');
    }
  }, [id]);

  useEffect(() => {
    let activeMount = true;
    const authToken = localStorage.getItem('token');
    axios
      .get(`http://localhost:5001/api/classes/${id}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      })
      .then((res) => {
        if (activeMount) {
          setClassroomDoc(res.data);
          setEnrolledStudents(res.data.students || []);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error(err);
        if (activeMount) {
          alert('Không thể tải thông tin lớp học');
        }
      });
    return () => {
      activeMount = false;
    };
  }, [id]);

  const enrollSingleStudent = async (event) => {
    event.preventDefault();
    try {
      const authToken = localStorage.getItem('token');
      await axios.post(
        `http://localhost:5001/api/classes/${id}/add-student`,
        { email: studentEmailInput },
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      setStudentEmailInput('');
      loadClassroomRoster();
      alert('Đã thêm sinh viên thành công!');
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi khi thêm sinh viên');
    }
  };

  const batchEnrollFromEmails = async (emailList) => {
    try {
      const authToken = localStorage.getItem('token');
      await axios.post(
        `http://localhost:5001/api/classes/${id}/import-students`,
        { emails: emailList },
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      loadClassroomRoster();
      alert(`Đã import thành công ${emailList.length} sinh viên!`);
    } catch {
      alert('Lỗi khi import danh sách');
    }
  };

  const handleRosterSpreadsheet = (event) => {
    const pickedFile = event.target.files[0];
    if (!pickedFile) return;
    const fileReader = new FileReader();
    fileReader.onload = async (loadEvt) => {
      const binaryContent = loadEvt.target.result;
      const workbook = XLSX.read(binaryContent, { type: 'binary' });
      const firstSheet = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheet];
      const rawRows = XLSX.utils.sheet_to_json(worksheet);

      const extractedEmails = rawRows.map((row) => row.Email || row.email).filter(Boolean);
      if (extractedEmails.length > 0) {
        batchEnrollFromEmails(extractedEmails);
      }
    };
    fileReader.readAsBinaryString(pickedFile);
  };

  if (isLoading) {
    return (
      <div className="class-detail-container">
        <TeacherSidebarShell />
        <div className="content-section" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Đang tải...</div>
      </div>
    );
  }

  return (
    <div className="class-detail-container">
      <TeacherSidebarShell />
      <div className="content-section">
        <div className="class-detail-header">
          <h1>Lớp: {classroomDoc?.className}</h1>
          <div className="class-code-badge">
            <span>Mã tham gia:</span>
            <strong>{classroomDoc?.joinCode}</strong>
          </div>
        </div>

        <div className="action-grid">
          <div className="action-card">
            <h3>Thêm sinh viên thủ công</h3>
            <form onSubmit={enrollSingleStudent}>
              <input
                type="email"
                placeholder="Nhập email sinh viên..."
                value={studentEmailInput}
                onChange={(e) => setStudentEmailInput(e.target.value)}
                required
              />
              <button type="submit">Thêm</button>
            </form>
          </div>

          <div className="action-card">
            <h3>Import từ Excel</h3>
            <input type="file" accept=".xlsx, .xls" onChange={handleRosterSpreadsheet} />
            <p className="hint">File cần có cột &quot;Email&quot;</p>
          </div>
        </div>

        <h2 className="student-list-heading">Danh sách sinh viên ({enrolledStudents.length})</h2>
        <div className="student-table-card">
          <table className="student-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {enrolledStudents.map((studentRow, idx) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{studentRow.hoTen || studentRow.username || 'Chưa cập nhật'}</td>
                  <td>{studentRow.email}</td>
                  <td><span className="status-joined">Đã tham gia</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ClassroomRosterPage;
