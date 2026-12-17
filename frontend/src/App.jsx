import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import PublicHeader from './components/PublicHeader';
import TeacherSidebarShell from './components/TeacherSidebarShell';
import RoleAccessGuard from './components/RoleAccessGuard';

import LandingPage from './pages/LandingPage';
import PlatformFeaturesPage from './pages/PlatformFeaturesPage';
import SignInPage from './pages/SignInPage';
import RegisterPage from './pages/RegisterPage';
import AccountSettingsPage from './pages/AccountSettingsPage';

import StudentDashboardPage from './pages/Student/StudentDashboardPage';
import StudentAssessmentListPage from './pages/Student/StudentAssessmentListPage';
import AssessmentBriefingPage from './pages/Student/AssessmentBriefingPage';
import ExamSessionPage from './pages/Student/ExamSessionPage';
import StudentScoreHistoryPage from './pages/Student/StudentScoreHistoryPage';
import SubmissionReviewPage from './pages/Student/SubmissionReviewPage';
import EnrollClassroomPage from './pages/Student/EnrollClassroomPage';

import TeacherDashboardPage from './pages/Teacher/TeacherDashboardPage';
import ExamSetupHubPage from './pages/Teacher/ExamSetupHubPage';
import ExamBuilderPage from './pages/Teacher/ExamBuilderPage';
import BulkQuestionImportPage from './pages/Teacher/BulkQuestionImportPage';
import AuthoringHubPage from './pages/Teacher/AuthoringHubPage';
import QuestionAuthorPage from './pages/Teacher/QuestionAuthorPage';
import TeacherScoreReportsPage from './pages/Teacher/TeacherScoreReportsPage';
import ClassroomManagerPage from './pages/Teacher/ClassroomManagerPage';
import ClassroomRosterPage from './pages/Teacher/ClassroomRosterPage';

import AdminOverviewPage from './pages/Admin/AdminOverviewPage';
import AccountProvisionPage from './pages/Admin/AccountProvisionPage';
import AccountDirectoryPage from './pages/Admin/AccountDirectoryPage';
import AdminAssessmentListPage from './pages/Admin/AdminAssessmentListPage';
import AdminScoreboardPage from './pages/Admin/AdminScoreboardPage';
import ActivityHistoryPage from './pages/Admin/ActivityHistoryPage';
import AdminQuestionCatalogPage from './pages/Admin/AdminQuestionCatalogPage';
import AdminQuestionEditorPage from './pages/Admin/AdminQuestionEditorPage';

const PendingFeatureShell = ({ title }) => (
  <div className="teacher-bg">
    <TeacherSidebarShell />
    <div className="app-content-container">
      <div className="modern-card" style={{ padding: '48px 32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <h2 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>{title}</h2>
        <p>Tính năng đang phát triển.</p>
      </div>
    </div>
  </div>
);

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<><PublicHeader /><LandingPage /></>} />
        <Route path="/features" element={<><PublicHeader /><PlatformFeaturesPage /></>} />
        <Route path="/login" element={<><PublicHeader /><SignInPage /></>} />
        <Route path="/signup" element={<><PublicHeader /><RegisterPage /></>} />

        <Route path="/student" element={<RoleAccessGuard allowedRole="student"><StudentDashboardPage /></RoleAccessGuard>} />
        <Route path="/student/join" element={<RoleAccessGuard allowedRole="student"><StudentAssessmentListPage /></RoleAccessGuard>} />
        <Route path="/student/history" element={<RoleAccessGuard allowedRole="student"><StudentScoreHistoryPage /></RoleAccessGuard>} />
        <Route path="/student/exam-detail/:id" element={<RoleAccessGuard allowedRole="student"><AssessmentBriefingPage /></RoleAccessGuard>} />
        <Route path="/student/take-exam/:id" element={<RoleAccessGuard allowedRole="student"><ExamSessionPage /></RoleAccessGuard>} />
        <Route path="/student/review/:id" element={<RoleAccessGuard allowedRole="student"><SubmissionReviewPage /></RoleAccessGuard>} />
        <Route path="/student/profile-edit" element={<RoleAccessGuard allowedRole="student"><AccountSettingsPage /></RoleAccessGuard>} />
        <Route path="/student/join-class" element={<RoleAccessGuard allowedRole="student"><EnrollClassroomPage /></RoleAccessGuard>} />

        <Route path="/teacher" element={<RoleAccessGuard allowedRole="teacher"><TeacherDashboardPage /></RoleAccessGuard>} />
        <Route path="/teacher/organize" element={<RoleAccessGuard allowedRole="teacher"><ExamSetupHubPage /></RoleAccessGuard>} />
        <Route path="/teacher/organize/bank" element={<RoleAccessGuard allowedRole="teacher"><ExamBuilderPage /></RoleAccessGuard>} />
        <Route path="/teacher/import" element={<RoleAccessGuard allowedRole="teacher"><BulkQuestionImportPage /></RoleAccessGuard>} />
        <Route path="/teacher/create" element={<RoleAccessGuard allowedRole="teacher"><AuthoringHubPage /></RoleAccessGuard>} />
        <Route path="/teacher/create-question" element={<RoleAccessGuard allowedRole="teacher"><QuestionAuthorPage /></RoleAccessGuard>} />
        <Route path="/teacher/create-exam" element={<RoleAccessGuard allowedRole="teacher"><PendingFeatureShell title="Tạo Bài Thi" /></RoleAccessGuard>} />
        <Route path="/teacher/history" element={<RoleAccessGuard allowedRole="teacher"><TeacherScoreReportsPage /></RoleAccessGuard>} />
        <Route path="/teacher/profile-edit" element={<RoleAccessGuard allowedRole="teacher"><AccountSettingsPage /></RoleAccessGuard>} />
        <Route path="/teacher/classes" element={<RoleAccessGuard allowedRole="teacher"><ClassroomManagerPage /></RoleAccessGuard>} />
        <Route path="/teacher/class/:id" element={<RoleAccessGuard allowedRole="teacher"><ClassroomRosterPage /></RoleAccessGuard>} />

        <Route path="/admin" element={<RoleAccessGuard allowedRole="admin"><AdminOverviewPage /></RoleAccessGuard>} />
        <Route path="/admin/create-user" element={<RoleAccessGuard allowedRole="admin"><AccountProvisionPage /></RoleAccessGuard>} />
        <Route path="/admin/users" element={<RoleAccessGuard allowedRole="admin"><AccountDirectoryPage /></RoleAccessGuard>} />
        <Route path="/admin/exams" element={<RoleAccessGuard allowedRole="admin"><AdminAssessmentListPage /></RoleAccessGuard>} />
        <Route path="/admin/exams/:id/results" element={<RoleAccessGuard allowedRole="admin"><AdminScoreboardPage /></RoleAccessGuard>} />
        <Route path="/admin/audit-log" element={<RoleAccessGuard allowedRole="admin"><ActivityHistoryPage /></RoleAccessGuard>} />
        <Route path="/admin/question-bank" element={<RoleAccessGuard allowedRole="admin"><AdminQuestionCatalogPage /></RoleAccessGuard>} />
        <Route path="/admin/create-question" element={<RoleAccessGuard allowedRole="admin"><AdminQuestionEditorPage /></RoleAccessGuard>} />
      </Routes>
    </Router>
  );
}

export default App;
