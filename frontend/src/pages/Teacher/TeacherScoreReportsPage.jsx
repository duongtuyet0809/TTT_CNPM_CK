import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import renderMathInElement from 'katex/contrib/auto-render';
import { normalizeLatexText } from '../../utils/latexHelper';
import {
  exportSingleResultCsv,
  exportSingleResultExcel,
  resolveStudentFullName,
  slugifyVietnameseFilename
} from '../../utils/exportHelper';
import TeacherSidebarShell from '../../components/TeacherSidebarShell';
import './TeacherScoreReportsPage.css';

function TeacherScoreReportsPage() {
  const currentLocation = useLocation();
  const routerNavigate = useNavigate();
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
      setScoreRows(Array.isArray(payload) ? payload : []);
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
        if (activeMount) setScoreRows(Array.isArray(payload) ? payload : []);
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

  const activeExam = useMemo(
    () => examList.find((item) => item._id === chosenExamId) || null,
    [examList, chosenExamId]
  );

  const scoreStats = useMemo(() => {
    const total = scoreRows.length;
    if (total === 0) {
      return {
        total: 0,
        avg: 'Chưa có dữ liệu',
        max: 'Chưa có dữ liệu',
        min: 'Chưa có dữ liệu',
        distribution: [
          { label: 'Giỏi (8.0 – 10)', count: 0, pct: 0, color: '#10b981' },
          { label: 'Khá (6.5 – < 8.0)', count: 0, pct: 0, color: '#3b82f6' },
          { label: 'Trung bình (5.0 – < 6.5)', count: 0, pct: 0, color: '#f59e0b' },
          { label: 'Yếu / Kém (< 5.0)', count: 0, pct: 0, color: '#ef4444' }
        ]
      };
    }

    const numericScores = scoreRows.map((row) => Number(row.score || 0));
    const sum = numericScores.reduce((acc, val) => acc + val, 0);
    const maxVal = Math.max(...numericScores);
    const minVal = Math.min(...numericScores);

    const excellent = numericScores.filter((s) => s >= 8).length;
    const good = numericScores.filter((s) => s >= 6.5 && s < 8).length;
    const average = numericScores.filter((s) => s >= 5 && s < 6.5).length;
    const weak = numericScores.filter((s) => s < 5).length;

    return {
      total,
      avg: (sum / total).toFixed(2),
      max: maxVal.toFixed(2),
      min: minVal.toFixed(2),
      distribution: [
        { label: 'Giỏi (8.0 – 10)', count: excellent, pct: Math.round((excellent / total) * 100), color: '#10b981' },
        { label: 'Khá (6.5 – < 8.0)', count: good, pct: Math.round((good / total) * 100), color: '#3b82f6' },
        { label: 'Trung bình (5.0 – < 6.5)', count: average, pct: Math.round((average / total) * 100), color: '#f59e0b' },
        { label: 'Yếu / Kém (< 5.0)', count: weak, pct: Math.round((weak / total) * 100), color: '#ef4444' }
      ]
    };
  }, [scoreRows]);

  const exportScoreboardSpreadsheet = () => {
    if (!scoreRows || scoreRows.length === 0) {
      return alert('Chưa có bài nộp nào để xuất bảng điểm!');
    }

    const examTitle = activeExam ? activeExam.title : 'Bai_Thi';
    const fallbackClassName = activeExam?.classId?.className || '—';

    const sheetRows = scoreRows.map((entry, idx) => ({
      'STT': idx + 1,
      'Họ và tên': resolveStudentFullName(entry),
      'Mã SV': entry.student?.studentCode || '',
      'Lớp': entry.className || fallbackClassName,
      'Email': entry.student?.email || 'Trống',
      'Số câu đúng': entry.correctCount,
      'Tổng số câu': entry.totalQuestions,
      'Điểm số (Thang 10)': entry.score,
      'Thời gian nộp': entry.completedAt ? new Date(entry.completedAt).toLocaleString('vi-VN') : ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(sheetRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Bảng Điểm');

    const safeTitle = slugifyVietnameseFilename(examTitle, 'Bai_Thi');
    XLSX.writeFile(workbook, `Bang_diem_${safeTitle}.xlsx`, { bookType: 'xlsx' });
  };

  const exportStudentSubmission = async (entry, format = 'xlsx') => {
    const examTitle = activeExam ? activeExam.title : 'BaiThi';
    const fallbackClassName = activeExam?.classId?.className || '';
    try {
      const authToken = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5001/api/results/${entry._id}`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });
      if (res.ok) {
        const detailData = await res.json();
        const enriched = { ...detailData, className: detailData.className || entry.className || fallbackClassName };
        if (format === 'csv') {
          exportSingleResultCsv(enriched, examTitle);
        } else {
          exportSingleResultExcel(enriched, examTitle);
        }
        return;
      }
    } catch {
      // Fallback to summary export
    }
    const fallbackEntry = { ...entry, className: entry.className || fallbackClassName };
    if (format === 'csv') {
      exportSingleResultCsv(fallbackEntry, examTitle);
    } else {
      exportSingleResultExcel(fallbackEntry, examTitle);
    }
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
        <html lang="vi">
          <head>
            <meta charset="UTF-8" />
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
          <h2>Thống kê &amp; Bảng điểm bài thi</h2>
        </div>

        {isLoadingExams ? (
          <div className="modern-card" style={{ padding: 28, color: 'var(--text-muted)' }}>Đang tải danh sách bài thi...</div>
        ) : (
          <div className="history-toolbar-card">
            <select value={chosenExamId} onChange={(e) => setChosenExamId(e.target.value)} className="form-control history-exam-select">
              <option value="">-- Chọn bài thi --</option>
              {examList.map((examRow) => (
                <option key={examRow._id} value={examRow._id}>
                  {examRow.title} {examRow.classId?.className ? `(${examRow.classId.className})` : ''} — {new Date(examRow.startTime).toLocaleDateString('vi-VN')}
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
                title={!scoreRows.length ? 'Chưa có bài nộp để xuất bảng điểm' : 'Xuất bảng điểm ra Excel (.xlsx)'}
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

        {chosenExamId && !isLoadingScores && (
          <>
            <div className="report-stats-grid">
              <div className="report-stat-card">
                <span className="report-stat-label">Tổng lượt nộp</span>
                <strong className="report-stat-value">{scoreStats.total}</strong>
              </div>
              <div className="report-stat-card">
                <span className="report-stat-label">Điểm trung bình</span>
                <strong className="report-stat-value">{scoreStats.avg}</strong>
              </div>
              <div className="report-stat-card">
                <span className="report-stat-label">Điểm cao nhất</span>
                <strong className="report-stat-value text-emerald">{scoreStats.max}</strong>
              </div>
              <div className="report-stat-card">
                <span className="report-stat-label">Điểm thấp nhất</span>
                <strong className="report-stat-value text-rose">{scoreStats.min}</strong>
              </div>
            </div>

            <div className="score-distribution-card">
              <h3>Phổ điểm kỳ thi</h3>
              {scoreStats.total === 0 ? (
                <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '14px' }}>
                  Chưa có dữ liệu bài nộp để thống kê phổ điểm.
                </p>
              ) : (
                <div className="distribution-list">
                  {scoreStats.distribution.map((bucket) => (
                    <div key={bucket.label} className="distribution-row">
                      <span className="distribution-label">{bucket.label}</span>
                      <div className="distribution-bar-track">
                        <div
                          className="distribution-bar-fill"
                          style={{ width: `${bucket.pct}%`, backgroundColor: bucket.color }}
                        />
                      </div>
                      <span className="distribution-count">
                        {bucket.count} SV ({bucket.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {isLoadingScores ? (
          <div className="modern-card" style={{ padding: 28, color: 'var(--text-muted)' }}>Đang tải kết quả...</div>
        ) : (
          <div className="modern-table-card" style={{ overflowX: 'auto' }}>
            <table className="results-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Họ và tên</th>
                  <th>Lớp</th>
                  <th>Số câu đúng</th>
                  <th>Điểm</th>
                  <th>Thời gian nộp</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {scoreRows.map((entry, idx) => (
                  <tr key={entry._id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {resolveStudentFullName(entry)}
                      {entry.student?.studentCode && (
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
                          MSV: {entry.student.studentCode}
                        </div>
                      )}
                    </td>
                    <td>{entry.className || activeExam?.classId?.className || '—'}</td>
                    <td>{entry.correctCount}/{entry.totalQuestions}</td>
                    <td><span className="score-pill">{entry.score}</span></td>
                    <td>{entry.completedAt ? new Date(entry.completedAt).toLocaleString('vi-VN') : '—'}</td>
                    <td>
                      <div className="row-actions-group">
                        <button
                          type="button"
                          className="btn-view-detail"
                          onClick={() => routerNavigate(`/teacher/review/${entry._id}`)}
                        >
                          Xem chi tiết
                        </button>
                        <button
                          type="button"
                          className="btn-row-export"
                          onClick={() => exportStudentSubmission(entry, 'xlsx')}
                        >
                          Excel
                        </button>
                        <button
                          type="button"
                          className="btn-row-csv"
                          onClick={() => exportStudentSubmission(entry, 'csv')}
                        >
                          CSV
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {scoreRows.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                      {chosenExamId
                        ? 'Chưa có bài nộp nào cho kỳ thi này.'
                        : 'Vui lòng chọn một bài thi để xem thống kê và bảng điểm.'}
                    </td>
                  </tr>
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
