import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import Navbar from "./components/Layout/Navbar";
import Sidebar from "./components/Layout/Sidebar";
import LogHabitModal from "./components/Modals/LogHabitModal";
import ImportCsvModal from "./components/Modals/ImportCsvModal";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import HistoryPage from "./pages/HistoryPage";
import ModelInsightsPage from "./pages/ModelInsightsPage";

// Protected Route wrapper
const ProtectedLayout = ({ children, onOpenLogModal }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Loading PulseTrack AI...
          </span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar onOpenLogModal={() => onOpenLogModal()} />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
};

// Public Route (redirects to /dashboard if authenticated)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export const AppContent = () => {
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [modalInitialValues, setModalInitialValues] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleOpenLogModal = (initialValues = null) => {
    setModalInitialValues(initialValues);
    setIsLogModalOpen(true);
  };

  const handleOpenImportModal = () => {
    setIsImportModalOpen(true);
  };

  const handleLogSuccess = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicRoute>
              <AuthPage initialMode="login" />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <AuthPage initialMode="register" />
            </PublicRoute>
          }
        />

        {/* Protected App Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedLayout onOpenLogModal={handleOpenLogModal}>
              <DashboardPage
                onOpenLogModal={handleOpenLogModal}
                onOpenImportModal={handleOpenImportModal}
                refreshTrigger={refreshTrigger}
              />
            </ProtectedLayout>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedLayout onOpenLogModal={handleOpenLogModal}>
              <HistoryPage
                onOpenLogModal={handleOpenLogModal}
                onOpenImportModal={handleOpenImportModal}
                refreshTrigger={refreshTrigger}
              />
            </ProtectedLayout>
          }
        />
        <Route
          path="/model-insights"
          element={
            <ProtectedLayout onOpenLogModal={handleOpenLogModal}>
              <ModelInsightsPage />
            </ProtectedLayout>
          }
        />

        {/* Root fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>

      {/* Global Log Daily Habit Drawer / Modal */}
      <LogHabitModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        onSuccess={handleLogSuccess}
        initialValues={modalInitialValues}
      />

      {/* Global Real Student CSV Import Modal */}
      <ImportCsvModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={handleLogSuccess}
      />

      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          className:
            "!bg-slate-900 !text-slate-100 !border !border-slate-800 !text-xs !rounded-xl !shadow-xl",
          duration: 3500,
        }}
      />
    </>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
