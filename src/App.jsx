import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';

import DashboardPage from './pages/DashboardPage';
import SkillsPage from './pages/SkillsPage';
import RoadmapsPage from './pages/RoadmapsPage';
import DailyLearningPage from './pages/DailyLearningPage';
import DsaPage from './pages/DsaPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import HabitsPage from './pages/HabitsPage';
import RevisionsPage from './pages/RevisionsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import NotesPage from './pages/NotesPage';
import SettingsPage from './pages/SettingsPage';
import AuthPage from './pages/AuthPage';

function ProfileThemeSync() {
  const { profile } = useAuth();
  const { setThemeMode } = useTheme();

  useEffect(() => {
    const pref = profile?.theme_preference;
    if (pref === 'light' || pref === 'dark' || pref === 'system') {
      setThemeMode(pref);
    }
  }, [profile?.theme_preference, setThemeMode]);

  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ProfileThemeSync />
        <Routes>
        {/* Public Authentication Route */}
        <Route path="/auth" element={<AuthPage />} />

        {/* Protected Permanent Application Shell */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/skills" element={<SkillsPage />} />
            <Route path="/roadmaps" element={<RoadmapsPage />} />
            <Route path="/daily-learning" element={<DailyLearningPage />} />
            <Route path="/dsa" element={<DsaPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
            <Route path="/habits" element={<HabitsPage />} />
            <Route path="/revisions" element={<RevisionsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/settings" element={<SettingsPage />} />

            {/* Legacy route aliases preserved safely */}
            <Route path="/planner" element={<Navigate to="/roadmaps" replace />} />
            <Route path="/topics" element={<Navigate to="/roadmaps" replace />} />
            <Route path="/study-time" element={<Navigate to="/daily-learning" replace />} />
            <Route path="/reports" element={<Navigate to="/analytics" replace />} />
          </Route>
        </Route>

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </AuthProvider>
    </ThemeProvider>
  );
}
