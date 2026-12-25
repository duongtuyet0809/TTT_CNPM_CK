import * as XLSX from 'xlsx';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function slugifyVietnameseFilename(rawText, fallback = 'KhongTen') {
  if (!rawText) return fallback;
  const normalized = String(rawText)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return normalized || fallback;
}

export function resolveStudentFullName(record) {
  const candidate =
    record?.hoTen ||
    record?.student?.hoTen ||
    record?.student?.username ||
    '';
  const trimmed = String(candidate).trim();
  return trimmed || 'Chưa cập nhật';
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildNormalizedDetailRows(submission) {
  if (Array.isArray(submission?.chiTietBaiLam) && submission.chiTietBaiLam.length > 0) {
    return submission.chiTietBaiLam.map((item, idx) => ({
      questionNumber: item.questionNumber || idx + 1,
      questionText: item.questionText || '',
      dapAnDaChon: item.dapAnDaChon || 'Chưa chọn',
      dapAnDung: item.dapAnDung || '',
      statusLabel: item.isCorrect ? 'Đúng' : 'Sai'
    }));
  }

  const rawAnswers = Array.isArray(submission?.answers) ? submission.answers : [];
  return rawAnswers.map((ans, idx) => ({
    questionNumber: idx + 1,
    questionText: ans.questionText || '',
    dapAnDaChon: ans.selectedOption >= 0 ? (OPTION_LETTERS[ans.selectedOption] || String(ans.selectedOption)) : 'Chưa chọn',
    dapAnDung: ans.correctOption >= 0 ? (OPTION_LETTERS[ans.correctOption] || String(ans.correctOption)) : '',
    statusLabel: ans.isCorrect ? 'Đúng' : 'Sai'
  }));
}

export function exportSingleResultExcel(submission, examTitleOverride) {
  const studentName = resolveStudentFullName(submission);
  const examTitle = examTitleOverride || submission?.exam?.title || 'BaiThi';
  const summaryRows = [
    {
      'Họ và tên': studentName,
      'Email': submission?.student?.email || '',
      'Lớp': submission?.className || submission?.exam?.classId?.className || '',
      'Tên bài thi': examTitle,
      'Số câu đúng': submission?.correctCount ?? 0,
      'Tổng số câu': submission?.totalQuestions ?? 0,
      'Điểm số (Thang 10)': submission?.score ?? 0,
      'Thời gian nộp': submission?.completedAt
        ? new Date(submission.completedAt).toLocaleString('vi-VN')
        : ''
    }
  ];

  const workbook = XLSX.utils.book_new();
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Kết Quả');

  const detailItems = buildNormalizedDetailRows(submission);
  if (detailItems.length > 0) {
    const detailRows = detailItems.map((item) => ({
      'Câu': item.questionNumber,
      'Nội dung câu hỏi': item.questionText,
      'Đáp án học sinh chọn': item.dapAnDaChon,
      'Đáp án đúng': item.dapAnDung,
      'Trạng thái': item.statusLabel
    }));
    const detailSheet = XLSX.utils.json_to_sheet(detailRows);
    XLSX.utils.book_append_sheet(workbook, detailSheet, 'Chi Tiết Bài Làm');
  }

  const safeStudent = slugifyVietnameseFilename(studentName, 'HocSinh');
  const safeExam = slugifyVietnameseFilename(examTitle, 'BaiThi');
  XLSX.writeFile(workbook, `KetQua_${safeStudent}_${safeExam}.xlsx`, { bookType: 'xlsx' });
}

export function exportSingleResultCsv(submission, examTitleOverride) {
  const studentName = resolveStudentFullName(submission);
  const examTitle = examTitleOverride || submission?.exam?.title || 'BaiThi';
  const submittedTime = submission?.completedAt
    ? new Date(submission.completedAt).toLocaleString('vi-VN')
    : '';
  const detailItems = buildNormalizedDetailRows(submission);

  const lines = [
    ['Họ và tên học sinh', studentName],
    ['Email', submission?.student?.email || ''],
    ['Lớp', submission?.className || submission?.exam?.classId?.className || ''],
    ['Tên bài thi', examTitle],
    ['Điểm số (Thang 10)', submission?.score ?? 0],
    ['Số câu đúng', `${submission?.correctCount ?? 0}/${submission?.totalQuestions ?? 0}`],
    ['Thời gian nộp', submittedTime],
    [],
    ['Câu', 'Nội dung câu hỏi', 'Đáp án học sinh chọn', 'Đáp án đúng', 'Trạng thái'],
    ...detailItems.map((item) => [
      item.questionNumber,
      item.questionText,
      item.dapAnDaChon,
      item.dapAnDung,
      item.statusLabel
    ])
  ];

  const csvBody = '\uFEFF' + lines.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  const fileBlob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
  const objectUrl = URL.createObjectURL(fileBlob);
  const downloadAnchor = document.createElement('a');
  const safeStudent = slugifyVietnameseFilename(studentName, 'HocSinh');
  const safeExam = slugifyVietnameseFilename(examTitle, 'BaiThi');
  downloadAnchor.href = objectUrl;
  downloadAnchor.download = `KetQua_${safeStudent}_${safeExam}.csv`;
  downloadAnchor.click();
  URL.revokeObjectURL(objectUrl);
}
