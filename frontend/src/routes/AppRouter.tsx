import React, { lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ProtectedRoute } from '../components/ProtectedRoute';

// Lazy load pages for better performance
const LandingPage = React.lazy(() => import('../pages/LandingPage'));
const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'));
const SignupPage = lazy(() => import('../features/auth/pages/SignupPage'));
const PlaylistsPage = lazy(() => import('../features/problems/pages/PlaylistsPage').then(module => ({ default: module.PlaylistsPage })));
const LearningPathsPage = lazy(() => import('../features/problems/pages/LearningPathsPage').then(module => ({ default: module.LearningPathsPage })));
const ProblemsPage = React.lazy(() => import('../features/problems/pages/ProblemsPage'));
const ProblemDetailPage = React.lazy(() => import('../features/problems/pages/ProblemDetailPage'));
const ProfilePage = React.lazy(() => import('../features/users/pages/ProfilePage'));
const BookmarksPage = React.lazy(() => import('../features/users/pages/BookmarksPage'));
const ContestsPage = React.lazy(() => import('../features/contests/pages/ContestsPage').then(m => ({ default: m.ContestsPage })));
const ContestDetailPage = React.lazy(() => import('../features/contests/pages/ContestDetailPage').then(m => ({ default: m.ContestDetailPage })));
const ContestArenaPage = React.lazy(() => import('../features/contests/pages/ContestArenaPage').then(m => ({ default: m.ContestArenaPage })));
const GlobalLeaderboardPage = React.lazy(() => import('../features/leaderboard/pages/GlobalLeaderboardPage').then(m => ({ default: m.GlobalLeaderboardPage })));
const AdminDashboardPage = React.lazy(() => import('../features/admin/pages/AdminDashboardPage').then(m => ({ default: m.AdminDashboardPage })));
const UserSettingsPage = React.lazy(() => import('../features/users/pages/UserSettingsPage').then(m => ({ default: m.UserSettingsPage })));

export const AppRouter: React.FC = () => {
  return (
    <React.Suspense fallback={<div className="flex-center" style={{ minHeight: '100vh' }}>Loading...</div>}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<LandingPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="signup" element={<SignupPage />} />
          <Route path="problems" element={<ProblemsPage />} />
          <Route path="playlists" element={<PlaylistsPage />} />
          <Route path="learning-paths" element={<LearningPathsPage />} />
          <Route 
            path="problems/:id" 
            element={
              <ProtectedRoute>
                <ProblemDetailPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="profile" 
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="bookmarks" 
            element={
              <ProtectedRoute>
                <BookmarksPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="settings" 
            element={
              <ProtectedRoute>
                <UserSettingsPage />
              </ProtectedRoute>
            } 
          />
          <Route path="contests" element={<ContestsPage />} />
          <Route path="contests/:id" element={<ContestDetailPage />} />
          <Route 
            path="contests/:id/arena" 
            element={
              <ProtectedRoute>
                <ContestArenaPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="contests/:contestId/problems/:id" 
            element={
              <ProtectedRoute>
                <ProblemDetailPage />
              </ProtectedRoute>
            } 
          />
          <Route path="leaderboard" element={<GlobalLeaderboardPage />} />
          <Route 
            path="admin" 
            element={
              <ProtectedRoute>
                <AdminDashboardPage />
              </ProtectedRoute>
            } 
          />
        </Route>
      </Routes>
    </React.Suspense>
  );
};
