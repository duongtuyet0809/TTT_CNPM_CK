import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import FormulaText from '../../components/FormulaText';
import './QuestionAuthorPage.css';

const EXPECTED_COLUMNS = ['grade', 'class', 'difficulty', 'subject', 'question', 'a', 'b', 'c', 'd', 'answer', 'explanation'];
const PREVIEW_ROW_LIMIT = 10;

function splitDelimitedRow(rawLine) {
  const csvTokenRegex = /,(?=(?:[^"]*"[^"]*")*[^"]*$)/;
  return rawLine.split(csvTokenRegex).map((cell) => cell.replace(/^"|"$/g, '').replace(/""/g, '"'));
}

function parseSpreadsheetCsv(csvText) {
  const nonEmptyLines = csvText.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (!nonEmptyLines.length) return { error: 'File trống' };

  const normalizedHeaders = splitDelimitedRow(nonEmptyLines[0]).map((col) => col.trim().toLowerCase());
  const columnPositions = {};
  normalizedHeaders.forEach((colName, idx) => {
    columnPositions[colName] = idx;
  });

  for (const requiredCol of EXPECTED_COLUMNS) {
    if (!Object.prototype.hasOwnProperty.call(columnPositions, requiredCol)) {
      return { error: `Thiếu cột bắt buộc: ${requiredCol}` };
    }
  }

  const parsedRows = [];
  for (let lineIdx = 1; lineIdx < nonEmptyLines.length; lineIdx++) {
    const cells = splitDelimitedRow(nonEmptyLines[lineIdx]);
    if (cells.length < normalizedHeaders.length) continue;
    const record = {};
    for (const [colName, colIdx] of Object.entries(columnPositions)) {
      record[colName] = cells[colIdx] !== undefined ? cells[colIdx].trim() : '';
    }
    parsedRows.push(record);
  }

  return { headers: normalizedHeaders, rows: parsedRows };
}

function mapRowsToQuestionPayloads(parsedRows) {
  return parsedRows.map((row) => ({
    content: row.question || '',
    options: [
      { text: row.a || '' },
      { text: row.b || '' },
      { text: row.c || '' },
      { text: row.d || '' }
    ],
    correctAnswer: (row.answer || '').toUpperCase(),
    subject: row.subject || '',
    grade: row.grade || '',
    difficulty: row.difficulty || 'easy',
    explanation: row.explanation || ''
  }));
}

function BulkQuestionImportPage() {
  const routerNavigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState('');
  const [parsedRows, setParsedRows] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const readExcelFile = (pickedFile) => {
    setErrorMessage('');
    setParsedRows(null);
    if (!pickedFile) return;

    if (!pickedFile.name.toLowerCase().endsWith('.xlsx') && !pickedFile.name.toLowerCase().endsWith('.xls')) {
      setErrorMessage('Vui lòng chọn file Excel (.xlsx, .xls)');
      return;
    }

    const fileReader = new FileReader();
    fileReader.onload = (loadEvt) => {
      try {
        const bufferBytes = new Uint8Array(loadEvt.target.result);
        const workbook = XLSX.read(bufferBytes, { type: 'array' });
        const primarySheet = workbook.SheetNames[0];

        const csvString = XLSX.utils.sheet_to_csv(workbook.Sheets[primarySheet]);
        const parseOutcome = parseSpreadsheetCsv(csvString);

        if (parseOutcome.error) {
          setErrorMessage(parseOutcome.error);
          return;
        }
        if (!parseOutcome.rows.length) {
          setErrorMessage('File không có dòng dữ liệu nào');
          return;
        }

        const uniqueGrades = Array.from(new Set(parseOutcome.rows.map((r) => r.grade)));
        const uniqueClasses = Array.from(new Set(parseOutcome.rows.map((r) => r.class)));
        const uniqueSubjects = Array.from(new Set(parseOutcome.rows.map((r) => r.subject)));
        if (uniqueGrades.length > 1) return setErrorMessage(`Các dòng có nhiều khối khác nhau: ${uniqueGrades.join(', ')}`);
        if (uniqueClasses.length > 1) return setErrorMessage(`Các dòng có nhiều lớp khác nhau: ${uniqueClasses.join(', ')}`);
        if (uniqueSubjects.length > 1) return setErrorMessage(`Các dòng có nhiều môn khác nhau: ${uniqueSubjects.join(', ')}`);

        setParsedRows(parseOutcome.rows);
      } catch (err) {
        console.error('Failed to parse xlsx', err);
        setErrorMessage('Không thể đọc file Excel. Định dạng dữ liệu có thể không đúng.');
      }
    };
    fileReader.readAsArrayBuffer(pickedFile);
  };

  const commitQuestionImport = async () => {
    if (!parsedRows || !parsedRows.length) return setErrorMessage('Không có dữ liệu để import');

    setIsUploading(true);
    const questionPayloads = mapRowsToQuestionPayloads(parsedRows);
    const authToken = localStorage.getItem('token');

    try {
      const saveRequests = questionPayloads.map((item) =>
        fetch('http://localhost:5001/api/questions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': authToken ? `Bearer ${authToken}` : ''
          },
          body: JSON.stringify(item)
        })
      );

      await Promise.all(saveRequests);

      localStorage.removeItem('importedQuestions');
      localStorage.removeItem('importedMeta');

      alert(`Đã lưu thành công ${questionPayloads.length} câu hỏi vào Ngân hàng Database!`);
      routerNavigate('/teacher/organize/bank');
    } catch {
      setErrorMessage('Lỗi kết nối máy chủ khi đang lưu dữ liệu!');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="teacher-bg">
      <TeacherSidebarShell />
      <div className="create-exam-container">
        <div className="page-header">
          <h2>Import Câu Hỏi (Excel)</h2>
        </div>

        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div className="form-card">
            <div className="form-group">
              <label>Chọn file dữ liệu</label>
              <input type="file" accept=".xlsx,.xls" onChange={(e) => readExcelFile(e.target.files[0])} disabled={isUploading} />
            </div>

            {errorMessage && <div className="msg-box error">{errorMessage}</div>}

            {parsedRows && (
              <div>
                <div className="msg-box success">File hợp lệ: {parsedRows.length} câu (Khối {parsedRows[0].grade}, môn {parsedRows[0].subject})</div>
                <h3>Xem trước các câu hỏi</h3>
                <div style={{ maxHeight: 320, overflow: 'auto', border: '1px solid #eee', padding: 10 }}>
                  {parsedRows.slice(0, PREVIEW_ROW_LIMIT).map((row, idx) => (
                    <div key={idx} style={{ padding: 8, borderBottom: '1px solid #f3f3f3' }}>
                      <div style={{ fontWeight: 700 }}>{idx + 1}. <FormulaText text={row.question} /></div>
                      <div style={{ marginTop: 6 }}>
                        <div>A. <FormulaText text={row.a} /></div>
                        <div>B. <FormulaText text={row.b} /></div>
                        <div>C. <FormulaText text={row.c} /></div>
                        <div>D. <FormulaText text={row.d} /></div>
                        <div style={{ marginTop: 6, color: '#555' }}>Đáp án: {row.answer}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                  <button className="btn-create" onClick={commitQuestionImport} disabled={isUploading}>
                    {isUploading ? 'Đang lưu vào Database...' : 'Xác nhận import'}
                  </button>
                  <button className="btn-create" style={{ backgroundColor: '#eee', color: '#333' }} onClick={() => setParsedRows(null)} disabled={isUploading}>
                    Hủy
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default BulkQuestionImportPage;
