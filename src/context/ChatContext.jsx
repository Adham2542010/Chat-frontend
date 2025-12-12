import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSocket } from './SocketContext';

const ChatContext = createContext();

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

// Batch update helper for performance
const useBatchedState = (initialState, batchDelay = 16) => {
  const [state, setState] = useState(initialState);
  const pendingUpdates = useRef([]);
  const rafRef = useRef(null);

  const batchedSetState = useCallback((updater) => {
    pendingUpdates.current.push(updater);

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        setState(prev => {
          let newState = prev;
          pendingUpdates.current.forEach(update => {
            newState = typeof update === 'function' ? update(newState) : update;
          });
          pendingUpdates.current = [];
          rafRef.current = null;
          return newState;
        });
      });
    }
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return [state, batchedSetState, setState];
};

export const ChatProvider = ({ children }) => {
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, batchedSetMessages, setMessages] = useBatchedState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const { socket } = useSocket();
  
  // Refs for optimized event handling
  const activeConversationRef = useRef(activeConversation);
  const messageIdsRef = useRef(new Set());
  const statusUpdateQueue = useRef([]);
  const statusUpdateTimer = useRef(null);

  // Keep ref in sync
  useEffect(() => {
    activeConversationRef.current = activeConversation;
  }, [activeConversation]);

  // Rebuild message IDs set when messages change
  useEffect(() => {
    messageIdsRef.current = new Set(messages.map(m => m._id || m.id).filter(Boolean));
  }, [messages]);

  // Batched status update processor
  const processStatusUpdates = useCallback(() => {
    if (statusUpdateQueue.current.length === 0) return;

    const updates = [...statusUpdateQueue.current];
    statusUpdateQueue.current = [];

    batchedSetMessages(prev => {
      const messageMap = new Map(prev.map(m => [m._id || m.id, m]));
      
      updates.forEach(({ messageId, userId, deliveredAt, seenAt }) => {
        const msg = messageMap.get(messageId);
        if (!msg) return;

        const existingDelivery = Array.isArray(msg.delivery) ? [...msg.delivery] : [];
        const idx = existingDelivery.findIndex(d => d.user?.toString() === userId?.toString());

        const updatedEntry = {
          ...(idx >= 0 ? existingDelivery[idx] : { user: userId }),
          deliveredAt: deliveredAt || existingDelivery[idx]?.deliveredAt,
          seenAt: seenAt || existingDelivery[idx]?.seenAt,
        };

        if (idx >= 0) {
          existingDelivery[idx] = updatedEntry;
        } else {
          existingDelivery.push(updatedEntry);
        }

        messageMap.set(messageId, { ...msg, delivery: existingDelivery });
      });

      return Array.from(messageMap.values());
    });
  }, [batchedSetMessages]);

  // Listen for new messages and status updates
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message) => {
      const id = message._id || message.id;
      
      // Quick duplicate check using ref
      if (messageIdsRef.current.has(id)) return;
      
      batchedSetMessages(prev => {
        // Double-check in state
        if (prev.some(m => (m._id || m.id) === id)) return prev;
        return [...prev, { ...message, animate: true }];
      });

      // Remove animation after delay
      setTimeout(() => {
        batchedSetMessages(prev => 
          prev.map(m => (m._id || m.id) === id ? { ...m, animate: false } : m)
        );
      }, 300);
    };

    const handleUserTyping = (data) => {
      setTypingUsers(prev => {
        if (data.isTyping) {
          if (prev.some(u => u.userId === data.userId)) return prev;
          return [...prev, data];
        }
        return prev.filter(u => u.userId !== data.userId);
      });

      // Auto-clear typing after 5 seconds
      if (data.isTyping) {
        setTimeout(() => {
          setTypingUsers(prev => prev.filter(u => u.userId !== data.userId));
        }, 5000);
      }
    };

    const handleMessageStatusUpdate = ({ conversationId, messageId, userId, deliveredAt, seenAt }) => {
      // Queue status updates for batching
      statusUpdateQueue.current.push({ messageId, userId, deliveredAt, seenAt });

      // Process batch after short delay
      if (!statusUpdateTimer.current) {
        statusUpdateTimer.current = setTimeout(() => {
          processStatusUpdates();
          statusUpdateTimer.current = null;
        }, 50);
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('user_typing', handleUserTyping);
    socket.on('message_status_update', handleMessageStatusUpdate);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('user_typing', handleUserTyping);
      socket.off('message_status_update', handleMessageStatusUpdate);
      
      if (statusUpdateTimer.current) {
        clearTimeout(statusUpdateTimer.current);
      }
    };
  }, [socket, batchedSetMessages, processStatusUpdates]);

  const joinConversation = useCallback((conversationId) => {
    if (socket) {
      socket.emit('join_conversation', conversationId);
      setActiveConversation(conversationId);
    }
  }, [socket]);

  const sendMessage = useCallback((content, replyTo = null) => {
    if (socket && activeConversationRef.current) {
      socket.emit('send_message', {
        conversationId: activeConversationRef.current,
        content,
        replyTo
      });
    }
  }, [socket]);

  const startTyping = useCallback(() => {
    if (socket && activeConversationRef.current) {
      socket.emit('typing_start', activeConversationRef.current);
    }
  }, [socket]);

  const stopTyping = useCallback(() => {
    if (socket && activeConversationRef.current) {
      socket.emit('typing_stop', activeConversationRef.current);
    }
  }, [socket]);

  // Optimized clear messages
  const clearMessages = useCallback(() => {
    setMessages([]);
    messageIdsRef.current.clear();
  }, [setMessages]);

  const value = useMemo(() => ({
    conversations,
    activeConversation,
    messages,
    typingUsers,
    joinConversation,
    sendMessage,
    startTyping,
    stopTyping,
    setConversations,
    setMessages,
    clearMessages
  }), [conversations, activeConversation, messages, typingUsers, joinConversation, sendMessage, startTyping, stopTyping, setMessages, clearMessages]);

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};