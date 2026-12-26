import React from 'react'
import { BrowserRouter as Router } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { AuthProvider } from './context/AuthContext'
import { SocketProvider } from './context/SocketContext'
import { ThemeProvider } from './components/ui/theme-provider'
import { ToastProvider } from './components/ui/toast'
import AppRouter from './router'

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider defaultTheme="light" storageKey="chat-app-ui-theme">
        <ToastProvider>
          <AuthProvider>
            <SocketProvider>
              <Router>
                <AppRouter />
              </Router>
            </SocketProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}

export default App
