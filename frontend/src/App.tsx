import { Navigate, Route, Routes } from "react-router-dom";
import { AboutPage } from "@/pages/marketing/AboutPage";
import { ContactPage } from "@/pages/marketing/ContactPage";
import { FacultyMarketingPage } from "@/pages/marketing/FacultyMarketingPage";
import { FeaturesPage } from "@/pages/marketing/FeaturesPage";
import { HomePage } from "@/pages/marketing/HomePage";
import { HowItWorksPage } from "@/pages/marketing/HowItWorksPage";
import { PricingPage } from "@/pages/marketing/PricingPage";
import { StudentsPage } from "@/pages/marketing/StudentsPage";
import {
  ForgotPasswordPage,
  OnboardingPage,
  ResetPasswordPage,
  SignInPage,
  SignUpPage,
  VerifyEmailPage,
} from "@/pages/AuthPages";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardPage } from "@/pages/app/DashboardPage";
import { ProjectsPage } from "@/pages/app/ProjectsPage";
import { ProjectDetailPage } from "@/pages/app/ProjectDetailPage";
import { InvitationsPage } from "@/pages/app/InvitationsPage";
import { NotificationsPage } from "@/pages/app/NotificationsPage";
import { SettingsPage } from "@/pages/app/SettingsPage";
import { FacultyPage } from "@/pages/app/FacultyPage";
import { AdminPage } from "@/pages/app/AdminPage";
import { ContributionsPage } from "@/pages/app/ContributionsPage";
import { ActivityPage } from "@/pages/app/ActivityPage";
import { AnalysisPage } from "@/pages/app/AnalysisPage";
import { EvidencePage } from "@/pages/app/EvidencePage";
import { AnalyticsPage } from "@/pages/app/AnalyticsPage";
import { ReportsPage } from "@/pages/app/ReportsPage";
import { TeamPage } from "@/pages/app/TeamPage";
import { TasksPage } from "@/pages/app/TasksPage";
import { IntegrationsPage } from "@/pages/app/IntegrationsPage";
import { FacultyShell } from "@/components/layout/FacultyShell";
import { FacultyDashboardPage } from "@/pages/faculty/FacultyDashboardPage";
import { ClassesPage } from "@/pages/faculty/ClassesPage";
import { ClassDetailPage } from "@/pages/faculty/ClassDetailPage";
import { FacultyStudentsPage } from "@/pages/faculty/FacultyStudentsPage";
import { FacultyProjectsPage } from "@/pages/faculty/FacultyProjectsPage";
import { FacultyAnalysisPage } from "@/pages/faculty/FacultyAnalysisPage";
import { FacultyReviewsPage } from "@/pages/faculty/FacultyReviewsPage";
import { FacultyReportsPage } from "@/pages/faculty/FacultyReportsPage";
import { FacultyNotificationsPage } from "@/pages/faculty/FacultyNotificationsPage";
import { FacultySettingsPage } from "@/pages/faculty/FacultySettingsPage";
import { GlobalBackground } from "@/components/marketing/BackgroundVideo";
import { Cursor, PageTransition, ScrollProgress, ScrollToTop } from "@/components/motion";

export function App() {
  return (
    <>
      <GlobalBackground />
      <ScrollProgress />
      <ScrollToTop />
      <Cursor />
      <PageTransition>
        <Routes>
          {/* Public marketing */}
          <Route path="/" element={<HomePage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />

          {/* Faculty: public landing at /faculty, application at /faculty/* */}
          <Route path="/faculty">
            <Route index element={<FacultyMarketingPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <FacultyShell />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<FacultyDashboardPage />} />
              <Route path="classes" element={<ClassesPage />} />
              <Route path="classes/:classId" element={<ClassDetailPage />} />
              <Route path="students" element={<FacultyStudentsPage />} />
              <Route path="projects" element={<FacultyProjectsPage />} />
              <Route path="analysis" element={<FacultyAnalysisPage />} />
              <Route path="reviews" element={<FacultyReviewsPage />} />
              <Route path="reports" element={<FacultyReportsPage />} />
              <Route path="notifications" element={<FacultyNotificationsPage />} />
              <Route path="settings" element={<FacultySettingsPage />} />
              <Route path="*" element={<Navigate to="/faculty/dashboard" replace />} />
            </Route>
          </Route>

          {/* Authentication */}
          <Route path="/login" element={<SignInPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />

          {/* Student and shared workspace */}
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="projects/:projectId" element={<ProjectDetailPage />} />
            <Route path="team" element={<TeamPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="contributions" element={<ContributionsPage />} />
            <Route path="activity" element={<ActivityPage />} />
            <Route path="evidence" element={<EvidencePage />} />
            <Route path="analysis" element={<AnalysisPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="invitations" element={<InvitationsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="integrations" element={<IntegrationsPage />} />
            <Route path="faculty" element={<FacultyPage />} />
            <Route path="admin" element={<AdminPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PageTransition>
    </>
  );
}
