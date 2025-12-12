import React from 'react'
import { BrowserRouter as Router } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { SocketProvider } from './context/SocketContext'
import { ThemeProvider } from './components/ui/theme-provider'
import AppRouter from './router'

function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="chat-app-ui-theme">
      <AuthProvider>
      
        <SocketProvider>
          <Router>
            <AppRouter />
          </Router>
        </SocketProvider>
      
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App