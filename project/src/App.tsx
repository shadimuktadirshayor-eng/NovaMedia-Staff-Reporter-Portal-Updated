import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/lib/auth';
import { Spinner } from '@/components/ui';
import { SiteLayout } from '@/layouts/SiteLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Landing } from '@/pages/public/Landing';
import { VerifyPage } from '@/pages/public/Verify';
import { RegisterPage } from '@/pages/auth/Register';
import { LoginPage } from '@/pages/auth/Login';
import { ReporterDashboard } from '@/pages/dashboard/ReporterDashboard';
import { ReporterProfile } from '@/pages/dashboard/ReporterProfile';
import { ReporterIdCard } from '@/pages/dashboard/ReporterIdCard';
import { SubmitNews } from '@/pages/dashboard/SubmitNews';
import { MySubmissions } from '@/pages/dashboard/MySubmissions';
import { AdminOverview } from '@/pages/admin/Overview';
import { AdminReports } from '@/pages/admin/Reports';
import { AdminApplications } from '@/pages/admin/Applications';
import { AdminStaff } from '@/pages/admin/Staff';
import { AdminAudit } from '@/pages/admin/Audit';
import { AdminInvitations } from '@/pages/admin/Invitations';

function FullScreenSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <Spinner label="Loading…" />
    </div>
  );
}

/** Gate: signed-in staff/editors only. */
function RequireStaff({ children }: { children: React.ReactNode }) {
  const { sessionLoaded, profile, isEditor } = useAuth();
  if (!sessionLoaded) return <FullScreenSpinner />;
  if (!profile) return <Navigate to="/login" replace />;
  if (!isEditor) return <Navigate to="/dashboard" replace />;
  return <DashboardLayout>{children}</DashboardLayout>;
}

/** Gate: any signed-in user (reporter portal). */
function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { sessionLoaded, profile, isAdmin } = useAuth();
  if (!sessionLoaded) return <FullScreenSpinner />;
  if (!profile) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/admin" replace />;
  return <DashboardLayout>{children}</DashboardLayout>;
}

function RequireUser({ children }: { children: React.ReactNode }) {
  const { sessionLoaded, profile } = useAuth();
  if (!sessionLoaded) return <FullScreenSpinner />;
  if (!profile) return <Navigate to="/login" replace />;
  return <DashboardLayout>{children}</DashboardLayout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/verify/:code" element={<VerifyPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
          </Route>

          {/* Reporter portal */}
          <Route
            path="/dashboard"
            element={
              <RequireUser>
                <ReporterDashboard />
              </RequireUser>
            }
          />
          <Route
            path="/dashboard/profile"
            element={
              <RequireUser>
                <ReporterProfile />
              </RequireUser>
            }
          />
          <Route
            path="/dashboard/id-card"
            element={
              <RequireUser>
                <ReporterIdCard />
              </RequireUser>
            }
          />
          <Route
            path="/dashboard/submit"
            element={
              <RequireUser>
                <SubmitNews />
              </RequireUser>
            }
          />
          <Route
            path="/dashboard/submissions"
            element={
              <RequireUser>
                <MySubmissions />
              </RequireUser>
            }
          />

          {/* Admin area */}
          <Route
            path="/admin/reports"
            element={
              <RequireStaff>
                <AdminReports />
              </RequireStaff>
            }
          />
          <Route
            path="/admin/applications"
            element={
              <RequireStaff>
                <AdminApplications />
              </RequireStaff>
            }
          />
          <Route
            path="/admin/staff"
            element={
              <RequireStaff>
                <AdminStaff />
              </RequireStaff>
            }
          />
          <Route
            path="/admin/audit"
            element={
              <RequireAdmin>
                <AdminAudit />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/invitations"
            element={
              <RequireAdmin>
                <AdminInvitations />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireStaff>
                <AdminOverview />
              </RequireStaff>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
