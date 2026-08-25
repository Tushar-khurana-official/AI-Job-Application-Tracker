import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ApplicationDetail from './pages/ApplicationDetail.jsx';
import JobPostings from './pages/JobPostings.jsx';
import JobPostingDetail from './pages/JobPostingDetail.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/postings"
        element={
          <ProtectedRoute>
            <JobPostings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/postings/:id"
        element={
          <ProtectedRoute>
            <JobPostingDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/applications/:id"
        element={
          <ProtectedRoute>
            <ApplicationDetail />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}