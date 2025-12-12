import React, { createContext, useContext, useEffect, useState, useMemo, useCallback, useRef } from 'react';
import socketService from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionState, setConnectionState] = useState('disconnected'); // 'connecting', 'connected', 'disconnected', 'reconnecting'
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const reconnectTimeoutRef = useRef(null);
  const mountedRef = useRef(true);

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!user) {
      // Disconnect when user logs out
      socketService.disconnect();
      setSocket(null);
      setIsConnected(false);
      setConnectionState('disconnected');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    setConnectionState('connecting');
    const socketInstance = socketService.connect(token);
    
    const handleConnect = () => {
      if (!mountedRef.current) return;
      setIsConnected(true);
      setConnectionState('connected');
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ Socket connected');
      }
    };

    const handleDisconnect = (reason) => {
      if (!mountedRef.current) return;
      setIsConnected(false);
      setConnectionState(reason === 'io client disconnect' ? 'disconnected' : 'reconnecting');
      if (process.env.NODE_ENV === 'development') {
        console.log('❌ Socket disconnected:', reason);
      }
    };

    const handleReconnect = (attemptNumber) => {
      if (!mountedRef.current) return;
      setIsConnected(true);
      setConnectionState('connected');
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 Socket reconnected after', attemptNumber, 'attempts');
      }
    };

    const handleReconnectAttempt = (attemptNumber) => {
      if (!mountedRef.current) return;
      setConnectionState('reconnecting');
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 Reconnection attempt', attemptNumber);
      }
    };

    const handleConnectError = (error) => {
      if (!mountedRef.current) return;
      setConnectionState('reconnecting');
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Socket connection error:', error.message);
      }
    };

    socketInstance.on('connect', handleConnect);
    socketInstance.on('disconnect', handleDisconnect);
    socketInstance.on('reconnect', handleReconnect);
    socketInstance.on('reconnect_attempt', handleReconnectAttempt);
    socketInstance.on('connect_error', handleConnectError);

    setSocket(socketInstance);

    return () => {
      socketInstance.off('connect', handleConnect);
      socketInstance.off('disconnect', handleDisconnect);
      socketInstance.off('reconnect', handleReconnect);
      socketInstance.off('reconnect_attempt', handleReconnectAttempt);
      socketInstance.off('connect_error', handleConnectError);
      socketService.disconnect();
      setIsConnected(false);
      setConnectionState('disconnected');
    };
  }, [user]);

  // Handle group creation events
  useEffect(() => {
    if (!socket) return;

    const handleGroupCreated = (newGroup) => {
      if (!mountedRef.current) return;
      setGroup(newGroup);
    };

    socket.on('group_created', handleGroupCreated);

    return () => {
      socket.off('group_created', handleGroupCreated);
    };
  }, [socket]);

  // Emit helper with connection check
  const emit = useCallback((event, data, callback) => {
    if (socket?.connected) {
      socket.emit(event, data, callback);
      return true;
    }
    if (process.env.NODE_ENV === 'development') {
      console.warn('Socket not connected, cannot emit:', event);
    }
    return false;
  }, [socket]);

  const value = useMemo(() => ({
    socket,
    isConnected,
    connectionState,
    group,
    emit
  }), [socket, isConnected, connectionState, group, emit]);

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};