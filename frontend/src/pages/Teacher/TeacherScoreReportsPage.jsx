import React, { useEffect, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import * as XLSX from 'xlsx';
import renderMathInElement from 'katex/contrib/auto-render';
import { normalizeLatexText } from '../../utils/latexHelper';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import './TeacherScoreReportsPage.css';

function TeacherScoreReportsPage() {
  const currentLocation = useLocation();
  const [examList, setExamList] = useState([]);
  const [chosenExamId, setChosenExamId] = useState(currentLocation.state?.selectedExamId || '');
  const [scoreRows, setScoreRows] = useState([]);
  const [isLoadingExams, setIsLoadingExams] = useState(true);
  const [isLoadingScores, setIsLoadingScores] = useState(false);

  const loadExamResults = useCallback(async (examId) => {
    setIsLoadingScores(true);
    try {
      const res = await fetch(`http://localhost:5001/api/results/exam/${examId}`);
      const payload = await res.json();
      setScoreRows(payload);
    } catch (err) {
      console.error('Lỗi khi lấy kết quả', err);
      setScoreRows([]);
    } finally {
      setIsLoadingScores(false);
    }
  }, []);

  useEffect(() => {
    let activeMount = true;
    const cachedRaw = localStorage.getItem('currentUser');
    const account = cachedRaw ? JSON.parse(cachedRaw) : null;
    if (!account) {
      Promise.resolve().then(() => {
        if (activeMount) {
          setExamList([]);
          setIsLoadingExams(false);
        }
      });
      return () => {
        activeMount = false;
      };
    }

    fetch(`http://localhost:5001/api/exams?creator=${account.id || account._id}`)
      .then((res) => res.json())
      .then((payload) => {
        if (!activeMount) return;
        const normalized = Array.isArray(payload) ? payload : [];
        setExamList(normalized);
        if (currentLocation.state?.selectedExamId && normalized.find((item) => item._id === currentLocation.state.selectedExamId)) {
          setChosenExamId(currentLocation.state.selectedExamId);
        }
      })
      .catch((err) => {
        console.error('Lỗi khi lấy danh sách bài thi của giáo viên', err);
        if (activeMount) setExamList([]);
      })
      .finally(() => {
        if (activeMount) setIsLoadingExams(false);
      });

    return () => {
      activeMount = false;
    };
  }, [currentLocation.state]);

  useEffect(() => {
    let activeMount = true;
    if (!chosenExamId) {
      Promise.resolve().then(() => {
        if (activeMount) setScoreRows([]);
      });
      return () => {
        activeMount = false;
      };
    }

    Promise.resolve()
      .then(() => {
        if (activeMount) setIsLoadingScores(true);
        return fetch(`http://localhost:5001/api/results/exam/${chosenExamId}`);
      })
      .then((res) => res.json())
      .then((payload) => {
        if (activeMount) setScoreRows(payload);
      })
      .catch((err) => {
        console.error('Lỗi khi lấy kết quả', err);
        if (activeMount) setScoreRows([]);
      })
      .finally(() => {
        if (activeMount) setIsLoadingScores(false);
      });

    return () => {
      activeMount = false;
    };
  }, [chosenExamId]);

  const exportScoreboardSpreadsheet = () => {
    if (!scoreRows || scoreRows.length === 0) {
      return alert('Không có dữ liệu điểm số để xuất file!');
    }

    const activeExam = examList.find((item) => item._id === chosenExamId);
    const examTitle = activeExam ? activeExam.title : 'Bai_Thi';

    const sheetRows = scoreRows.map((entry, idx) => ({
      'STT': idx + 1,
      'Họ và tên': entry.student?.name || entry.student?.fullName || entry.student?.email || 'Chưa cập nhật',
      'Email': entry.student?.email || 'Trống',
      'Số câu đúng': entry.correctCount,
      'Tổng số câu': entry.totalQuestions,
      'Điểm số (Thang 10)': entry.score,
      'Thời gian nộp': entry.completedAt ? new Date(entry.completedAt).toLocaleString('vi-VN') : ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(sheetRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Bảng Điểm');

    const safeTitle = examTitle.replace(/[^a-zA-Z0-9]/g, '_');
    XLSX.writeFile(workbook, `Bang_diem_${safeTitle}.xlsx`);
  };

  const printAssessmentPdf = async () => {
    if (!chosenExamId) return alert('Vui lòng chọn bài thi!');

    try {
      const authToken = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/exams/${chosenExamId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });

      if (!res.ok) throw new Error('Không thể lấy dữ liệu đề thi');
      const examDoc = await res.json();

      const popupWindow = window.open('', '_blank');

      let renderedMarkup = '';
      examDoc.questions.forEach((questionItem, idx) => {
        const qText = normalizeLatexText(questionItem.questionText);
        const optA = normalizeLatexText(questionItem.options?.[0] ?? '');
        const optB = normalizeLatexText(questionItem.options?.[1] ?? '');
        const optC = normalizeLatexText(questionItem.options?.[2] ?? '');
        const optD = normalizeLatexText(questionItem.options?.[3] ?? '');
        renderedMarkup += `
          <div class="question-block">
            <p class="question-text"><strong>Câu ${idx + 1}:</strong> ${qText}</p>
            <div class="options-grid">
              <div>A. ${optA}</div>
              <div>B. ${optB}</div>
              <div>C. ${optC}</div>
              <div>D. ${optD}</div>
            </div>
          </div>
        `;
      });

      popupWindow.document.write(`
        <html>
          <head>
            <title>Đề thi: ${examDoc.title}</title>
            <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">
            <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js"></script>
            <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/contrib/auto-render.min.js"></script>
            <style>
              body { font-family: 'Times New Roman', Times, serif; padding: 30px; line-height: 1.6; color: #000; font-size: 14px; }
              .header-table { width: 100%; border-collapse: collapse; margin-bottom: 25px; }
              .header-table td { border: none; padding: 0; text-align: center; vertical-align: top; }
              .title-section { text-align: center; margin: 30px 0; }
              .title-section h2 { margin: 0; text-transform: uppercase; font-size: 16px; font-weight: bold; }
              .title-section p { margin: 6px 0 0 0; font-style: italic; }
              .code-box { border: 1px solid #000; padding: 5px 15px; display: inline-block; font-weight: bold; margin-top: 10px; font-size: 15px; }
              .question-block { margin-bottom: 22px; page-break-inside: avoid; }
              .question-text { margin: 0 0 8px 0; text-align: justify; }
              .options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding-left: 20px; }
              @media print {
                @page { size: A4; margin: 20mm 15mm; }
                body { padding: 0; }
              }
            </style>
          </head>
          <body>
            <table class="header-table">
              <tr>
                <td style="width: 45%; font-weight: bold;">
                  TRƯỜNG ĐẠI HỌC SƯ PHẠM TP.HCM<br>
                  <span style="font-weight: normal; font-style: italic; font-size: 13px;">KHOA CÔNG NGHỆ THÔNG TIN</span>
                </td>
                <td style="width: 55%; font-weight: bold;">
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br>
                  <span style="font-weight: normal; font-style: italic; text-decoration: underline;">Độc lập - Tự do - Hạnh phúc</span>
                </td>
              </tr>
            </table>

            <div class="title-section">
              <h2>KỲ THI: ${examDoc.title.toUpperCase()}</h2>
              <p>Môn kiểm tra: <strong>${examDoc.subject || 'Trắc nghiệm chung'}</strong> — Khối: ${examDoc.grade || 'Tự do'}</p>
              <p>Thời gian làm bài: <strong>${examDoc.durationMinutes || 45} phút</strong> (Không kể thời gian phát đề)</p>
              <div class="code-box">MÃ ĐỀ THI: ${examDoc._id.toString().substring(18).toUpperCase()}</div>
            </div>

            <div style="border-top: 1px dashed #000; margin-bottom: 25px;"></div>

            <div class="questions-container">
              ${renderedMarkup}
            </div>

            <script>
              function triggerPrint() {
                if (window.renderMathInElement) {
                  window.renderMathInElement(document.body, {
                    delimiters: [
                      { left: '$$', right: '$$', display: true },
                      { left: '$', right: '$', display: false },
                      { left: '\\\\(', right: '\\\\)', display: false },
                      { left: '\\\\[', right: '\\\\]', display: true }
                    ],
                    throwOnError: false
                  });
                }
                setTimeout(function() {
                  window.print();
                  setTimeout(function() { window.close(); }, 500);
                }, 400);
              }
              if (document.readyState === 'complete') {
                triggerPrint();
              } else {
                window.addEventListener('load', triggerPrint);
              }
            </script>
          </body>
        </html>
      `);
      popupWindow.document.close();

      try {
        renderMathInElement(popupWindow.document.body, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false },
            { left: '\\[', right: '\\]', display: true }
          ],
          throwOnError: false
        });
      } catch (err) {
        console.warn('Lỗi render KaTeX khi in:', err);
      }
    } catch (err) {
      alert('Có lỗi xảy ra: ' + err.message);
    }
  };

  return (
    <div className="teacher-bg">
      <TeacherSidebarShell />
      <div className="teacher-results-container">
        <div className="history-top-bar">
          <h2>Lịch sử bài thi</h2>
        </div>

        {isLoadingExams ? (
          <div className="modern-card" style={{ padding: 28, color: 'var(--text-muted)' }}>Đang tải danh sách bài thi...</div>
        ) : (
          <div className="history-toolbar-card">
            <select value={chosenExamId} onChange={(e) => setChosenExamId(e.target.value)} className="form-control history-exam-select">
              <option value="">-- Chọn bài thi --</option>
              {examList.map((examRow) => (
                <option key={examRow._id} value={examRow._id}>
                  {examRow.title} ({new Date(examRow.startTime).toLocaleDateString('vi-VN')})
                </option>
              ))}
            </select>

            <div className="history-actions-group">
              <button className="btn-refresh" onClick={() => loadExamResults(chosenExamId)} disabled={!chosenExamId}>
                Làm mới
              </button>

              <button
                className="btn-export-excel"
                onClick={exportScoreboardSpreadsheet}
                disabled={!scoreRows.length}
              >
                Xuất Excel Bảng Điểm
              </button>

              <button
                className="btn-export-pdf"
                onClick={printAssessmentPdf}
                disabled={!chosenExamId}
              >
                Xuất Đề PDF
              </button>
            </div>
          </div>
        )}

        {isLoadingScores ? (
          <div className="modern-card" style={{ padding: 28, color: 'var(--text-muted)' }}>Đang tải kết quả...</div>
        ) : (
          <div className="modern-table-card">
            <table className="results-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Học sinh</th>
                  <th>Điểm</th>
                  <th>Số câu đúng</th>
                  <th>Tổng câu</th>
                </tr>
              </thead>
              <tbody>
                {scoreRows.map((entry, idx) => (
                  <tr key={entry._id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {entry.student?.name || entry.student?.fullName || entry.student?.username || entry.student?.email}
                    </td>
                    <td><span className="score-pill">{entry.score}</span></td>
                    <td>{entry.correctCount}</td>
                    <td>{entry.totalQuestions}</td>
                  </tr>
                ))}
                {scoreRows.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>Không có kết quả.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default TeacherScoreReportsPage;
