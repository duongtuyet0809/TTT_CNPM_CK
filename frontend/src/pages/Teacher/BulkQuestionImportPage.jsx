import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import FormulaText from '../../components/FormulaText';
import './QuestionAuthorPage.css';

const VALID_ANSWERS = ['A', 'B', 'C', 'D'];

function parseCsvRecords(rawCsvText) {
  const cleanedText = String(rawCsvText || '').replace(/^\uFEFF/, '');
  const records = [];
  let currentRow = [];
  let currentCell = '';
  let insideQuotes = false;

  for (let i = 0; i < cleanedText.length; i++) {
    const ch = cleanedText[i];
    const nextCh = cleanedText[i + 1];

    if (insideQuotes) {
      if (ch === '"' && nextCh === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        insideQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      insideQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r' && nextCh === '\n') {
      currentRow.push(currentCell);
      records.push(currentRow);
      currentRow = [];
      currentCell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell);
      records.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    records.push(currentRow);
  }

  return records.filter((row) => row.some((cell) => String(cell || '').trim() !== ''));
}

function normalizeDifficulty(rawValue) {
  const lowered = String(rawValue || '').trim().toLowerCase();
  if (['easy', 'dễ', 'de'].includes(lowered)) return 'easy';
  if (['hard', 'khó', 'kho'].includes(lowered)) return 'hard';
  return 'medium';
}

function mapRawRecord(recordObj, defaultSubject, defaultGrade) {
  const pick = (...keys) => {
    for (const k of keys) {
      if (recordObj[k] !== undefined && recordObj[k] !== null && String(recordObj[k]).trim() !== '') {
        return String(recordObj[k]).trim();
      }
    }
    return '';
  };

  return {
    question_text: pick('question_text', 'question', 'content', 'noi_dung'),
    option_a: pick('option_a', 'a', 'opt_a'),
    option_b: pick('option_b', 'b', 'opt_b'),
    option_c: pick('option_c', 'c', 'opt_c'),
    option_d: pick('option_d', 'd', 'opt_d'),
    correct_answer: pick('correct_answer', 'answer', 'dap_an').toUpperCase(),
    topic: pick('topic', 'chu_de'),
    difficulty: normalizeDifficulty(pick('difficulty', 'do_kho')),
    explanation: pick('explanation', 'giai_thich'),
    subject: pick('subject', 'mon_hoc') || defaultSubject,
    grade: pick('grade', 'khoi') || defaultGrade
  };
}

function BulkQuestionImportPage() {
  const routerNavigate = useNavigate();
  const [defaultSubject, setDefaultSubject] = useState('Toán');
  const [defaultGrade, setDefaultGrade] = useState('12');
  const [existingContentSet, setExistingContentSet] = useState(() => new Set());
  const [errorMessage, setErrorMessage] = useState('');
  const [previewRows, setPreviewRows] = useState([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [importSummary, setImportSummary] = useState(null);

  useEffect(() => {
    fetch('http://localhost:5001/api/questions')
      .then((res) => res.json())
      .then((list) => {
        if (Array.isArray(list)) {
          setExistingContentSet(new Set(list.map((q) => String(q.content || '').trim().toLowerCase())));
        }
      })
      .catch(() => {});
  }, []);

  const validateParsedObjects = (rawObjects) => {
    const seenInFile = new Set();
    const validated = rawObjects.map((rawObj, idx) => {
      const normalized = mapRawRecord(rawObj, defaultSubject, defaultGrade);
      const rowErrors = [];

      if (!normalized.question_text) {
        rowErrors.push('Thiếu nội dung câu hỏi');
      }
      if (!normalized.option_a || !normalized.option_b || !normalized.option_c || !normalized.option_d) {
        rowErrors.push('Thiếu phương án A/B/C/D');
      }
      if (!VALID_ANSWERS.includes(normalized.correct_answer)) {
        rowErrors.push('Đáp án đúng phải là A, B, C hoặc D');
      }

      const contentKey = normalized.question_text.toLowerCase();
      if (contentKey) {
        if (seenInFile.has(contentKey)) {
          rowErrors.push('Trùng câu hỏi trong file');
        } else if (existingContentSet.has(contentKey)) {
          rowErrors.push('Trùng câu hỏi đã có trong ngân hàng');
        }
        seenInFile.add(contentKey);
      }

      return {
        rowKey: `row-${idx + 1}`,
        rowNumber: idx + 1,
        ...normalized,
        errors: rowErrors,
        isValid: rowErrors.length === 0
      };
    });

    setPreviewRows(validated);
    setSelectedRowKeys(validated.filter((r) => r.isValid).map((r) => r.rowKey));
  };

  const handleFilePick = (pickedFile) => {
    setErrorMessage('');
    setPreviewRows([]);
    setSelectedRowKeys([]);
    if (!pickedFile) return;

    const lowerName = pickedFile.name.toLowerCase();
    const isCsv = lowerName.endsWith('.csv');
    const isExcel = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls');

    if (!isCsv && !isExcel) {
      setErrorMessage('Vui lòng chọn file CSV (.csv) hoặc Excel (.xlsx, .xls).');
      return;
    }

    const fileReader = new FileReader();
    if (isCsv) {
      fileReader.onload = (loadEvt) => {
        try {
          const textContent = String(loadEvt.target.result || '');
          const matrix = parseCsvRecords(textContent);
          if (matrix.length < 2) {
            setErrorMessage('File CSV không có dòng dữ liệu nào.');
            return;
          }
          const headers = matrix[0].map((h) => String(h || '').trim().toLowerCase());
          const objects = matrix.slice(1).map((cells) => {
            const obj = {};
            headers.forEach((h, i) => {
              obj[h] = cells[i] !== undefined ? cells[i] : '';
            });
            return obj;
          });
          validateParsedObjects(objects);
        } catch (err) {
          console.error('CSV parse error', err);
          setErrorMessage('Không thể đọc file CSV. Vui lòng kiểm tra mã hóa UTF-8 và định dạng cột.');
        }
      };
      fileReader.readAsText(pickedFile, 'UTF-8');
    } else {
      fileReader.onload = (loadEvt) => {
        try {
          const bufferBytes = new Uint8Array(loadEvt.target.result);
          const workbook = XLSX.read(bufferBytes, { type: 'array', codepage: 65001 });
          const primarySheet = workbook.SheetNames[0];
          const rawJson = XLSX.utils.sheet_to_json(workbook.Sheets[primarySheet], { defval: '' });
          if (!rawJson.length) {
            setErrorMessage('File Excel không có dòng dữ liệu nào.');
            return;
          }
          const normalizedKeysObjects = rawJson.map((row) => {
            const mapped = {};
            Object.keys(row).forEach((k) => {
              mapped[String(k).trim().toLowerCase()] = row[k];
            });
            return mapped;
          });
          validateParsedObjects(normalizedKeysObjects);
        } catch (err) {
          console.error('XLSX parse error', err);
          setErrorMessage('Không thể đọc file Excel. Định dạng dữ liệu có thể không đúng.');
        }
      };
      fileReader.readAsArrayBuffer(pickedFile);
    }
  };

  const validRows = previewRows.filter((r) => r.isValid);
  const invalidRows = previewRows.filter((r) => !r.isValid);
  const allValidSelected = validRows.length > 0 && validRows.every((r) => selectedRowKeys.includes(r.rowKey));

  const toggleRowSelection = (rowKey) => {
    setSelectedRowKeys((prev) =>
      prev.includes(rowKey) ? prev.filter((k) => k !== rowKey) : [...prev, rowKey]
    );
  };

  const toggleSelectAllValid = () => {
    if (allValidSelected) {
      setSelectedRowKeys([]);
    } else {
      setSelectedRowKeys(validRows.map((r) => r.rowKey));
    }
  };

  const submitSelectedQuestions = async (attachToNewExam) => {
    const rowsToSave = previewRows.filter((r) => r.isValid && selectedRowKeys.includes(r.rowKey));
    if (rowsToSave.length === 0) {
      setErrorMessage('Vui lòng tick chọn ít nhất 1 câu hỏi hợp lệ để import.');
      return;
    }

    setIsUploading(true);
    setErrorMessage('');
    const authToken = localStorage.getItem('token');
    const cachedAccount = JSON.parse(localStorage.getItem('currentUser') || '{}');

    const questionPayloads = rowsToSave.map((row) => ({
      content: row.question_text,
      options: [
        { key: 'A', text: row.option_a },
        { key: 'B', text: row.option_b },
        { key: 'C', text: row.option_c },
        { key: 'D', text: row.option_d }
      ],
      correctAnswer: row.correct_answer,
      topic: row.topic,
      difficulty: row.difficulty,
      explanation: row.explanation,
      subject: row.subject || defaultSubject,
      grade: row.grade || defaultGrade,
      author: cachedAccount.id || cachedAccount._id
    }));

    try {
      const res = await fetch('http://localhost:5001/api/questions/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': authToken ? `Bearer ${authToken}` : ''
        },
        body: JSON.stringify({
          questions: questionPayloads,
          author: cachedAccount.id || cachedAccount._id
        })
      });

      const payload = await res.json();
      if (!res.ok) {
        setErrorMessage(payload.message || 'Import thất bại');
        return;
      }

      const createdIds = Array.isArray(payload.createdQuestions)
        ? payload.createdQuestions.map((q) => q._id)
        : [];

      if (attachToNewExam && createdIds.length > 0) {
        alert(payload.message || `Đã import thành công ${createdIds.length} câu hỏi!`);
        routerNavigate('/teacher/organize/bank', {
          state: {
            preselectedQuestionIds: createdIds,
            initialSourceFilter: 'import',
            initialBatchId: payload.batchId || 'All'
          }
        });
      } else {
        setImportSummary({
          message: payload.message || `Đã import thành công ${createdIds.length} câu hỏi!`,
          batchId: payload.batchId || '',
          createdIds,
          createdCount: createdIds.length
        });
        setPreviewRows([]);
        setSelectedRowKeys([]);
      }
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
          <h2>Import Câu Hỏi (CSV UTF-8 / Excel)</h2>
        </div>

        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <div className="form-card">
            <div className="form-row" style={{ marginBottom: '12px' }}>
              <div className="form-group">
                <label>Môn học mặc định (nếu file không có cột subject)</label>
                <select value={defaultSubject} onChange={(e) => setDefaultSubject(e.target.value)}>
                  <option value="Toán">Toán</option>
                  <option value="Vật Lý">Vật Lý</option>
                  <option value="Hóa Học">Hóa Học</option>
                  <option value="Tiếng Anh">Tiếng Anh</option>
                  <option value="Ngữ văn">Ngữ văn</option>
                  <option value="Sinh Học">Sinh Học</option>
                </select>
              </div>
              <div className="form-group">
                <label>Khối lớp mặc định (nếu file không có cột grade)</label>
                <select value={defaultGrade} onChange={(e) => setDefaultGrade(e.target.value)}>
                  <option value="10">Lớp 10</option>
                  <option value="11">Lớp 11</option>
                  <option value="12">Lớp 12</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Chọn file CSV (UTF-8) hoặc Excel (.xlsx, .xls)</label>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => handleFilePick(e.target.files[0])}
                disabled={isUploading}
              />
              <small style={{ color: '#64748b', display: 'block', marginTop: '6px' }}>
                Các cột chuẩn: <code>question_text, option_a, option_b, option_c, option_d, correct_answer, topic, difficulty, explanation</code>
              </small>
            </div>

            {errorMessage && <div className="msg-box error">{errorMessage}</div>}

            {importSummary && (
              <div
                style={{
                  marginTop: '14px',
                  padding: '16px',
                  borderRadius: '10px',
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  color: '#065f46'
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '15px', marginBottom: '6px' }}>
                  ✓ {importSummary.message}
                </div>
                {importSummary.batchId && (
                  <div style={{ fontSize: '13px', marginBottom: '12px' }}>
                    Mã đợt import: <code>{importSummary.batchId}</code>
                  </div>
                )}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-create"
                    style={{ background: '#059669' }}
                    onClick={() =>
                      routerNavigate(
                        `/teacher/create-question?source=import${importSummary.batchId ? `&batchId=${encodeURIComponent(importSummary.batchId)}` : ''}`
                      )
                    }
                  >
                    Mở danh sách Câu hỏi đã import
                  </button>
                  <button
                    type="button"
                    className="btn-create"
                    onClick={() =>
                      routerNavigate('/teacher/organize/bank', {
                        state: {
                          preselectedQuestionIds: importSummary.createdIds,
                          initialSourceFilter: 'import',
                          initialBatchId: importSummary.batchId || 'All'
                        }
                      })
                    }
                  >
                    Dựng đề từ bộ vừa import ({importSummary.createdCount} câu)
                  </button>
                </div>
              </div>
            )}

            {previewRows.length > 0 && (
              <div style={{ marginTop: '16px' }}>
                <div className="msg-box success" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <span>
                    Tổng: <strong>{previewRows.length}</strong> dòng — Hợp lệ: <strong>{validRows.length}</strong> — Lỗi/trùng: <strong>{invalidRows.length}</strong> — Đang chọn: <strong>{selectedRowKeys.length}</strong>
                  </span>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={allValidSelected}
                      onChange={toggleSelectAllValid}
                      disabled={validRows.length === 0}
                    />
                    Chọn tất cả dòng hợp lệ
                  </label>
                </div>

                <div style={{ maxHeight: 420, overflow: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px', marginTop: '12px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                        <th style={{ padding: '10px' }}>Chọn</th>
                        <th style={{ padding: '10px' }}>Dòng</th>
                        <th style={{ padding: '10px' }}>Nội dung (LaTeX)</th>
                        <th style={{ padding: '10px' }}>Đáp án A / B / C / D</th>
                        <th style={{ padding: '10px' }}>Đúng</th>
                        <th style={{ padding: '10px' }}>Chủ đề / Độ khó</th>
                        <th style={{ padding: '10px' }}>Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row) => (
                        <tr
                          key={row.rowKey}
                          style={{
                            borderBottom: '1px solid #f1f5f9',
                            background: row.isValid ? '#ffffff' : '#fef2f2'
                          }}
                        >
                          <td style={{ padding: '10px', textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              disabled={!row.isValid}
                              checked={selectedRowKeys.includes(row.rowKey)}
                              onChange={() => toggleRowSelection(row.rowKey)}
                            />
                          </td>
                          <td style={{ padding: '10px', fontWeight: 600 }}>{row.rowNumber}</td>
                          <td style={{ padding: '10px', maxWidth: '280px' }}>
                            <FormulaText text={row.question_text} />
                          </td>
                          <td style={{ padding: '10px', maxWidth: '260px' }}>
                            <div>A. <FormulaText text={row.option_a} /></div>
                            <div>B. <FormulaText text={row.option_b} /></div>
                            <div>C. <FormulaText text={row.option_c} /></div>
                            <div>D. <FormulaText text={row.option_d} /></div>
                          </td>
                          <td style={{ padding: '10px', fontWeight: 700, color: '#059669' }}>{row.correct_answer || '—'}</td>
                          <td style={{ padding: '10px' }}>
                            <div>{row.topic || '—'}</div>
                            <small style={{ color: '#64748b' }}>{row.difficulty}</small>
                          </td>
                          <td style={{ padding: '10px' }}>
                            {row.isValid ? (
                              <span style={{ color: '#059669', fontWeight: 700 }}>✓ Hợp lệ</span>
                            ) : (
                              <div style={{ color: '#dc2626', fontWeight: 600 }}>
                                {row.errors.join('; ')}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-create"
                    onClick={() => submitSelectedQuestions(true)}
                    disabled={isUploading || selectedRowKeys.length === 0}
                  >
                    {isUploading ? 'Đang lưu...' : `Lưu & Gắn vào đề thi ngay (${selectedRowKeys.length} câu)`}
                  </button>
                  <button
                    type="button"
                    className="btn-create"
                    style={{ backgroundColor: '#059669' }}
                    onClick={() => submitSelectedQuestions(false)}
                    disabled={isUploading || selectedRowKeys.length === 0}
                  >
                    {isUploading ? 'Đang lưu...' : 'Chỉ lưu vào Ngân hàng'}
                  </button>
                  <button
                    type="button"
                    className="btn-create"
                    style={{ backgroundColor: '#eee', color: '#333' }}
                    onClick={() => {
                      setPreviewRows([]);
                      setSelectedRowKeys([]);
                    }}
                    disabled={isUploading}
                  >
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
