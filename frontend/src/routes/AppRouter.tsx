import React, { lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { NotFoundPage } from '../pages/NotFoundPage';

// Lazy load pages for better performance
const LandingPage = React.lazy(() => import('../pages/LandingPage'));
const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'));
const SignupPage = lazy(() => import('../features/auth/pages/SignupPage'));
const ForgotPasswordPage = lazy(() => import('../features/auth/pages/ForgotPasswordPage'));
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
const RoomsListPage = React.lazy(() => import('../features/rooms/pages/RoomsListPage').then(m => ({ default: m.RoomsListPage })));
const CreateRoomPage = React.lazy(() => import('../features/rooms/pages/CreateRoomPage').then(m => ({ default: m.CreateRoomPage })));
const JoinRoomPage = React.lazy(() => import('../features/rooms/pages/JoinRoomPage').then(m => ({ default: m.JoinRoomPage })));
const CollabRoomPage = React.lazy(() => import('../features/rooms/pages/CollabRoomPage').then(m => ({ default: m.CollabRoomPage })));

export const AppRouter: React.FC = () => {
  return (
    <React.Suspense fallback={<div className="flex-center" style={{ minHeight: '100vh' }}>Loading...</div>}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<LandingPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="signup" element={<SignupPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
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
          <Route path="profile" element={<ProfilePage />} />
          <Route path="profile/:username" element={<ProfilePage />} />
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
          <Route path="rooms" element={<RoomsListPage />} />
          <Route 
            path="rooms/create" 
            element={
              <ProtectedRoute>
                <CreateRoomPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="rooms/join/:code" 
            element={
              <ProtectedRoute>
                <JoinRoomPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="rooms/:id" 
            element={
              <ProtectedRoute>
                <CollabRoomPage />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </React.Suspense>
  );
};
