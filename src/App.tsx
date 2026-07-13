import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthProvider';
import ProtectedRoute from './router/ProtectedRoute';

import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';

// Assets
import AssetList from './pages/assets/AssetList';
import AssetForm from './pages/assets/AssetForm';
import AssetDetails from './pages/assets/AssetDetails';

// Public
import PublicAssetPage from './pages/public/PublicAssetPage';

// Issues
import IssueList from './pages/issues/IssueList';
import IssueForm from './pages/issues/IssueForm';
import IssueDetailsAdmin from './pages/issues/IssueDetailsAdmin';

// Technician
import MyTasks from './pages/technician/MyTasks';
import TaskExecution from './pages/technician/TaskExecution';

import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <AuthProvider>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/public/asset/:assetCode" element={<PublicAssetPage />} />
          
          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            
            {/* Asset Routes */}
            <Route path="/assets" element={<AssetList />} />
            <Route path="/assets/new" element={<AssetForm />} />
            <Route path="/assets/:id/edit" element={<AssetForm />} />
            <Route path="/assets/:id" element={<AssetDetails />} />
            
            {/* Issue Routes */}
            <Route path="/issues" element={<IssueList />} />
            <Route path="/issues/new" element={<IssueForm />} />
            <Route path="/issues/:id" element={<IssueDetailsAdmin />} />

            {/* Technician Routes */}
            <Route path="/my-tasks" element={<MyTasks />} />
            <Route path="/my-tasks/:id" element={<TaskExecution />} />
            
            {/* Add more protected routes here */}
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
      <Toaster position="top-right" />
    </AuthProvider>
  );
}

export default App;
