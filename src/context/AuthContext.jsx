import React, { createContext, useState, useContext, useEffect } from 'react';
import { authService } from '../services/auth';

// أنشئ الـ Context وعمله export
// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      
      if (token && userData) {
        // استخدم الـ user data من localStorage
        const parsedUser = JSON.parse(userData);
        console.log('🔍 AuthContext - User from localStorage:', parsedUser);
        setUser(parsedUser);
      }
    } catch (error) {
      console.error('AuthContext - Error checking auth:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const response = await authService.login(email, password);
    console.log('🔍 AuthContext - Login response:', response.user);
    
    // خزن كل بيانات اليوزر بما فيها الـ role
    setUser(response.user);
    localStorage.setItem('token', response.token);
    localStorage.setItem('user', JSON.stringify(response.user));
    
    return response;
  };

  const register = async (userData) => {
    const response = await authService.register(userData);
    console.log('🔍 AuthContext - Register response:', response);
    if (response?.status === 'success') {
      setUser(response.user);
      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
    }
    return response;
  };

  const verifyEmail = async (email, code) => {
    const response = await authService.verifyEmail(email, code);
    console.log('🔍 AuthContext - VerifyEmail response:', response.user);
    setUser(response.user);
    localStorage.setItem('token', response.token);
    localStorage.setItem('user', JSON.stringify(response.user));
    return response;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  };

  const updateProfile = (userData) => {
    const updatedUser = { ...user, ...userData };
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const value = {
    user,
    login,
    register,
    verifyEmail,
    logout,
    updateProfile,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};