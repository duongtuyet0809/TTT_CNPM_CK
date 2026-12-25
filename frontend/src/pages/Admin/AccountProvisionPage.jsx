import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import AdminSidebarShell from '../../components/AdminSidebarShell';
import './AccountProvisionPage.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_CODE_PATTERN = /^[a-zA-Z0-9]+$/;

function AccountProvisionPage() {
  const [accountForm, setAccountForm] = useState({
    name: '',
    studentCode: '',
    email: '',
    password: '',
    role: 'student'
  });
  const [singleNotice, setSingleNotice] = useState({ text: '', type: '' });
  const [batchNotice, setBatchNotice] = useState({ text: '', type: '' });
  const [isImportingBatch, setIsImportingBatch] = useState(false);

  const updateFormField = (event) => {
    setAccountForm({
      ...accountForm,
      [event.target.id]: event.target.value
    });
  };

  const submitSingleAccount = async (event) => {
    event.preventDefault();
    setSingleNotice({ text: '', type: '' });

    const trimmedName = accountForm.name.trim();
    const trimmedCode = accountForm.studentCode.trim();
    const trimmedEmail = accountForm.email.trim();
    const trimmedPassword = accountForm.password.trim();

    if (!trimmedName || !trimmedEmail || !trimmedPassword || (accountForm.role === 'student' && !trimmedCode)) {
      setSingleNotice({ text: 'Vui lòng nhập đầy đủ tất cả các thông tin bắt buộc.', type: 'error' });
      return;
    }

    if (trimmedCode && !STUDENT_CODE_PATTERN.test(trimmedCode)) {
      setSingleNotice({ text: 'Mã sinh viên không được chứa ký tự đặc biệt hoặc khoảng trắng.', type: 'error' });
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setSingleNotice({ text: 'Email không đúng định dạng. Vui lòng nhập lại (VD: user@school.com).', type: 'error' });
      return;
    }

    try {
      const response = await fetch('http://localhost:5001/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hoTen: trimmedName,
          username: trimmedName,
          studentCode: trimmedCode,
          email: trimmedEmail,
          password: trimmedPassword,
          role: accountForm.role,
          fullName: trimmedName
        }),
      });

      const responseData = await response.json();

      if (response.ok) {
        setSingleNotice({
          text: `Đã tạo tài khoản ${accountForm.role === 'teacher' ? 'Giáo viên' : 'Học sinh'} thành công!`,
          type: 'success'
        });
        setAccountForm({ name: '', studentCode: '', email: '', password: '', role: 'student' });
      } else {
        setSingleNotice({ text: responseData.message || 'Tạo thất bại', type: 'error' });
      }
    } catch {
      setSingleNotice({ text: 'Lỗi kết nối server', type: 'error' });
    }
  };

  const processBatchSpreadsheet = (event) => {
    const pickedFile = event.target.files[0];
    if (!pickedFile) return;

    setBatchNotice({ text: 'Đang đọc file Excel...', type: 'info' });
    setIsImportingBatch(true);

    const fileReader = new FileReader();
    fileReader.onload = async (loadEvt) => {
      try {
        const binaryContent = loadEvt.target.result;
        const workbook = XLSX.read(binaryContent, { type: 'binary' });
        const firstSheet = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheet];
        const rawRecords = XLSX.utils.sheet_to_json(worksheet);

        const normalizedUsers = rawRecords
          .map((row) => {
            const fullNameVal = row['Họ tên'] || row['Họ và tên'] || row['hoTen'] || row['Name'] || row['username'] || '';
            return {
              hoTen: fullNameVal,
              username: fullNameVal,
              studentCode: String(row['Mã SV'] || row['MaSV'] || row['studentCode'] || '').trim(),
              email: row['Email'] || row['email'],
              password: row['Mật khẩu'] || row['Password'] || row['password'],
              role: (row['Vai trò'] || row['Role'] || row['role'] || 'student').toLowerCase()
            };
          })
          .filter((item) => item.hoTen && item.email && item.password);

        if (normalizedUsers.length === 0) {
          setBatchNotice({
            text: 'Không tìm thấy dữ liệu hợp lệ trong file Excel. File cần có cột: Họ tên, Email, Mật khẩu, Vai trò.',
            type: 'error'
          });
          setIsImportingBatch(false);
          return;
        }

        const res = await fetch('http://localhost:5001/api/auth/bulk-register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ users: normalizedUsers })
        });

        const resultPayload = await res.json();
        if (res.ok) {
          setBatchNotice({ text: `🎉 ${resultPayload.message}`, type: 'success' });
        } else {
          setBatchNotice({ text: resultPayload.message || 'Import thất bại', type: 'error' });
        }
      } catch {
        setBatchNotice({ text: 'Có lỗi xảy ra khi xử lý file', type: 'error' });
      } finally {
        setIsImportingBatch(false);
        event.target.value = '';
      }
    };
    fileReader.readAsBinaryString(pickedFile);
  };

  return (
    <div className="admin-bg">
      <AdminSidebarShell />
      <div className="create-user-container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
          <div className="form-card" style={{ flex: 1, minWidth: '350px' }}>
            <h2>Tạo tài khoản đơn lẻ</h2>
            <p>Nhập thông tin bên dưới để tạo nhanh 1 tài khoản.</p>

            <form onSubmit={submitSingleAccount} noValidate>
              <div className="form-group">
                <label htmlFor="role">Loại tài khoản</label>
                <select id="role" value={accountForm.role} onChange={updateFormField} className="form-select">
                  <option value="student">Học sinh</option>
                  <option value="teacher">Giáo viên</option>
                </select>
              </div>

              {accountForm.role === 'student' && (
                <div className="form-group">
                  <label htmlFor="studentCode">Mã sinh viên</label>
                  <input
                    type="text"
                    id="studentCode"
                    value={accountForm.studentCode}
                    onChange={updateFormField}
                    placeholder="Ví dụ: SV2026001 (chỉ gồm chữ và số)"
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="name">Họ và tên</label>
                <input type="text" id="name" value={accountForm.name} onChange={updateFormField} placeholder="Ví dụ: Nguyễn Văn A" />
              </div>

              <div className="form-group">
                <label htmlFor="email">Email đăng nhập</label>
                <input type="email" id="email" value={accountForm.email} onChange={updateFormField} placeholder="user@school.com" />
              </div>

              <div className="form-group">
                <label htmlFor="password">Mật khẩu</label>
                <input type="text" id="password" value={accountForm.password} onChange={updateFormField} placeholder="Nhập mật khẩu..." />
              </div>

              {singleNotice.text && <div className={`message-box ${singleNotice.type}`}>{singleNotice.text}</div>}
              <button type="submit" className="btn-create">Tạo tài khoản</button>
            </form>
          </div>

          <div className="form-card" style={{ flex: 1, minWidth: '350px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h2>Import tài khoản hàng loạt</h2>
              <p>Tải lên file Excel danh sách tài khoản để hệ thống tự động thiết lập.</p>

              <div style={{ background: '#f8fafc', border: '2px dashed #cbd5e1', padding: '40px 20px', borderRadius: '12px', textAlign: 'center', marginTop: '20px' }}>
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  id="excel-file"
                  onChange={processBatchSpreadsheet}
                  disabled={isImportingBatch}
                  style={{ display: 'none' }}
                />
                <label htmlFor="excel-file" style={{ cursor: isImportingBatch ? 'not-allowed' : 'pointer', color: '#3b82f6', fontWeight: 'bold', display: 'block' }}>
                  {isImportingBatch ? 'Đang xử lý tải lên...' : '➔ Bấm vào đây để chọn file Excel'}
                </label>
              </div>

              <div style={{ marginTop: '20px', fontSize: '13px', color: '#64748b', lineHeight: '1.6' }}>
                <strong>📌 Định dạng file Excel chuẩn:</strong>
                <ul style={{ paddingLeft: '20px', marginTop: '5px' }}>
                  <li>File cần có các cột tiêu đề ở dòng đầu tiên: <code>Họ tên</code>, <code>Email</code>, <code>Mật khẩu</code>, <code>Vai trò</code> (tùy chọn <code>Mã SV</code>).</li>
                  <li>Cột <strong>Vai trò</strong> điền giá trị là: <code>student</code> hoặc <code>teacher</code>.</li>
                </ul>
              </div>
            </div>

            {batchNotice.text && (
              <div className={`message-box ${batchNotice.type}`} style={{ marginTop: '20px' }}>
                {batchNotice.text}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AccountProvisionPage;
