import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import NotFound from './pages/NotFound.jsx'
import { useAuth } from './hooks/useAuth'
import LoadingSpinner from './components/common/LoadingSpinner'

// Lazy load pages for code splitting
const Login = lazy(() => import('./pages/LogIn.jsx'))
const Register = lazy(() => import('./pages/Register.jsx'))
const Chat = lazy(() => import('./pages/Chat.jsx'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'))


const AppRouter = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return <LoadingSpinner />
  }

  return (
    <Suspense fallback={<LoadingSpinner />}>
    <Routes>
      <Route 
        path="/login" 
        element={!user ? <Login /> : <Navigate to="/chat" />} 
      />
      <Route 
        path="/register" 
        element={!user ? <Register /> : <Navigate to="/chat" />} 
      />
      
      {/* Chat routes with nested paths */}
      <Route 
        path="/chat" 
        element={user ? <Chat /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/chat/conversations" 
        element={user ? <Chat /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/chat/conversation/:conversationId" 
        element={user ? <Chat /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/chat/users" 
        element={user ? <Chat /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/chat/friends" 
        element={user ? <Chat /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/chat/profile" 
        element={user ? <Chat /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/chat/profile/:userId" 
        element={user ? <Chat /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/chat/settings" 
        element={user ? <Chat /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/chat/archived" 
        element={user ? <Chat /> : <Navigate to="/login" />} 
      />
      
      <Route 
        path="/admin" 
        element={user?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/chat" />} 
      />
      
      <Route path="/" element={<Navigate to="/chat" />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  )
}

export default AppRouter
