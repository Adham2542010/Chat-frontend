import React, { createContext, useContext, useEffect, useState, useMemo, useCallback, useRef } from 'react';
import socketService from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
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
  const userId = user?.id || user?._id || null;
  const [group, setGroup] = useState(null);
  const mountedRef = useRef(true);

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // When the user logs out (userId becomes null), reset socket state.
  // Render-phase adjustment instead of setState inside the effect below.
  const [prevUserId, setPrevUserId] = useState(userId);
  if (prevUserId !== userId && !userId) {
    setPrevUserId(userId);
    socketService.disconnect();
    setSocket(null);
    setIsConnected(false);
    setConnectionState('disconnected');
  }

  useEffect(() => {
    if (!userId) {
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- connecting state reflects a socket that was just created in this effect
    setConnectionState('connecting');
    const socketInstance = socketService.connect(token);
    
    const handleConnect = () => {
      if (!mountedRef.current) return;
      setIsConnected(true);
      setConnectionState('connected');
      if (import.meta.env.DEV) {
        console.log('✅ Socket connected');
      }
    };

    const handleDisconnect = (reason) => {
      if (!mountedRef.current) return;
      setIsConnected(false);
      setConnectionState(reason === 'io client disconnect' ? 'disconnected' : 'reconnecting');
      if (import.meta.env.DEV) {
        console.log('❌ Socket disconnected:', reason);
      }
    };

    const handleReconnect = (attemptNumber) => {
      if (!mountedRef.current) return;
      setIsConnected(true);
      setConnectionState('connected');
      if (import.meta.env.DEV) {
        console.log('🔄 Socket reconnected after', attemptNumber, 'attempts');
      }
    };

    const handleReconnectAttempt = (attemptNumber) => {
      if (!mountedRef.current) return;
      setConnectionState('reconnecting');
      if (import.meta.env.DEV) {
        console.log('🔄 Reconnection attempt', attemptNumber);
      }
    };

    const handleConnectError = (error) => {
      if (!mountedRef.current) return;
      setConnectionState('reconnecting');
      if (import.meta.env.DEV) {
        console.error('❌ Socket connection error:', error.message);
      }
    };

    socketInstance.on('connect', handleConnect);
    socketInstance.on('disconnect', handleDisconnect);
    socketInstance.on('connect_error', handleConnectError);
    // reconnect/reconnect_attempt are Manager events in Socket.IO v4
    const manager = socketInstance.io;
    manager.on('reconnect', handleReconnect);
    manager.on('reconnect_attempt', handleReconnectAttempt);

    setSocket(socketInstance);

    return () => {
      socketInstance.off('connect', handleConnect);
      socketInstance.off('disconnect', handleDisconnect);
      socketInstance.off('connect_error', handleConnectError);
      manager.off('reconnect', handleReconnect);
      manager.off('reconnect_attempt', handleReconnectAttempt);
      socketService.disconnect();
      setIsConnected(false);
      setConnectionState('disconnected');
    };
  }, [userId]);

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
    if (import.meta.env.DEV) {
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