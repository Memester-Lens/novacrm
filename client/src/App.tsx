import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { AppShell } from './components/layout/AppShell';
import { AnimatedPage } from './components/layout/AnimatedPage';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { Spinner } from './components/ui/Spinner';
import { Login } from './pages/auth/Login';
import { Dashboard } from './pages/Dashboard';
import { AccountList } from './pages/accounts/AccountList';
import { AccountDetail } from './pages/accounts/AccountDetail';
import { ContactList } from './pages/contacts/ContactList';
import { ContactDetail } from './pages/contacts/ContactDetail';
import { OpportunityList } from './pages/opportunities/OpportunityList';
import { OpportunityDetail } from './pages/opportunities/OpportunityDetail';
import { OpportunityPipeline } from './pages/opportunities/OpportunityPipeline';
import { NotFound } from './pages/NotFound';

function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function PublicRoute() {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export function App() {
  const checkAuth = useAuthStore((s) => s.checkAuth);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
        </Route>

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<ErrorBoundary><AnimatedPage><Dashboard /></AnimatedPage></ErrorBoundary>} />
            <Route path="/accounts" element={<ErrorBoundary><AnimatedPage><AccountList /></AnimatedPage></ErrorBoundary>} />
            <Route path="/accounts/:id" element={<ErrorBoundary><AnimatedPage><AccountDetail /></AnimatedPage></ErrorBoundary>} />
            <Route path="/contacts" element={<ErrorBoundary><AnimatedPage><ContactList /></AnimatedPage></ErrorBoundary>} />
            <Route path="/contacts/:id" element={<ErrorBoundary><AnimatedPage><ContactDetail /></AnimatedPage></ErrorBoundary>} />
            <Route path="/opportunities" element={<ErrorBoundary><AnimatedPage><OpportunityList /></AnimatedPage></ErrorBoundary>} />
            <Route path="/opportunities/pipeline" element={<ErrorBoundary><AnimatedPage><OpportunityPipeline /></AnimatedPage></ErrorBoundary>} />
            <Route path="/opportunities/:id" element={<ErrorBoundary><AnimatedPage><OpportunityDetail /></AnimatedPage></ErrorBoundary>} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        {/* Catch-all for unauthenticated users */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
