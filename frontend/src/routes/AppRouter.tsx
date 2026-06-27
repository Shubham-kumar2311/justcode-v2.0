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
        </Route>
      </Routes>
    </React.Suspense>
  );
};
