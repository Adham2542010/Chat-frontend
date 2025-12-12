import { useCallback, useRef, useMemo, useEffect, useState } from 'react';

/**
 * Debounce hook for performance optimization
 */
export const useDebounce = (value, delay = 300) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
};

/**
 * Throttle callback hook
 */
export const useThrottle = (callback, delay = 100) => {
  const lastRun = useRef(Date.now());
  const timeoutRef = useRef(null);

  return useCallback((...args) => {
    const now = Date.now();
    
    if (now - lastRun.current >= delay) {
      lastRun.current = now;
      callback(...args);
    } else {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        lastRun.current = Date.now();
        callback(...args);
      }, delay - (now - lastRun.current));
    }
  }, [callback, delay]);
};

/**
 * Optimized scroll handler with RAF
 */
export const useScrollHandler = (callback, deps = []) => {
  const rafRef = useRef(null);
  const lastScrollTop = useRef(0);

  const handleScroll = useCallback((e) => {
    if (rafRef.current) return;

    rafRef.current = requestAnimationFrame(() => {
      const { scrollTop, scrollHeight, clientHeight } = e.target;
      
      // Only trigger if scroll position changed significantly
      if (Math.abs(scrollTop - lastScrollTop.current) > 5) {
        lastScrollTop.current = scrollTop;
        callback({ scrollTop, scrollHeight, clientHeight });
      }
      
      rafRef.current = null;
    });
  }, [callback, ...deps]);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return handleScroll;
};

/**
 * Batch state updates for socket events
 */
export const useBatchedUpdates = (updateFn, delay = 50) => {
  const pendingUpdates = useRef([]);
  const timeoutRef = useRef(null);

  const addUpdate = useCallback((update) => {
    pendingUpdates.current.push(update);

    if (!timeoutRef.current) {
      timeoutRef.current = setTimeout(() => {
        const updates = [...pendingUpdates.current];
        pendingUpdates.current = [];
        timeoutRef.current = null;
        
        if (updates.length > 0) {
          updateFn(updates);
        }
      }, delay);
    }
  }, [updateFn, delay]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return addUpdate;
};

/**
 * Optimized message status tracking
 */
export const useMessageStatus = (messages, currentUserId, otherUserId) => {
  return useMemo(() => {
    const statusMap = new Map();
    
    messages.forEach(msg => {
      const id = msg._id || msg.id;
      if (!id) return;

      // Check for explicit status
      if (msg.status === 'sending' || msg.status === 'pending' || msg.status === 'error') {
        statusMap.set(id, msg.status);
        return;
      }
      
      if (msg.isTemporary && !msg.status) {
        statusMap.set(id, 'sending');
        return;
      }

      // Determine from delivery array
      const delivery = Array.isArray(msg.delivery) ? msg.delivery : [];
      const entry = delivery.find(d => d.user?.toString() === otherUserId?.toString());

      if (entry?.seenAt) {
        statusMap.set(id, 'seen');
      } else if (entry?.deliveredAt) {
        statusMap.set(id, 'delivered');
      } else {
        statusMap.set(id, 'sent');
      }
    });

    return statusMap;
  }, [messages, currentUserId, otherUserId]);
};

/**
 * Intersection observer for lazy loading
 */
export const useIntersectionObserver = (callback, options = {}) => {
  const targetRef = useRef(null);
  const observerRef = useRef(null);

  useEffect(() => {
    if (!targetRef.current) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            callback(entry);
          }
        });
      },
      { threshold: 0.1, ...options }
    );

    observerRef.current.observe(targetRef.current);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [callback, options]);

  return targetRef;
};

/**
 * Optimized typing indicator with auto-stop
 */
export const useTypingIndicator = (socket, conversationId) => {
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  const startTyping = useCallback(() => {
    if (!socket || !conversationId) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing_start', conversationId);
    }

    // Reset timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Auto-stop after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        socket.emit('typing_stop', conversationId);
      }
    }, 2000);
  }, [socket, conversationId]);

  const stopTyping = useCallback(() => {
    if (!socket || !conversationId) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    if (isTypingRef.current) {
      isTypingRef.current = false;
      socket.emit('typing_stop', conversationId);
    }
  }, [socket, conversationId]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return { startTyping, stopTyping };
};

/**
 * Message deduplication helper
 */
export const useMessageDeduplication = () => {
  const seenIds = useRef(new Set());
  const recentMessages = useRef(new Map()); // content -> timestamp

  const isDuplicate = useCallback((message) => {
    const id = message._id || message.id;
    
    // Check by ID
    if (id && !id.toString().startsWith('temp-')) {
      if (seenIds.current.has(id)) return true;
      seenIds.current.add(id);
    }

    // Check by content + timestamp for temp messages
    if (message.isTemporary) {
      const key = `${message.content}-${message.replyTo || 'none'}`;
      const lastSent = recentMessages.current.get(key);
      const now = Date.now();
      
      if (lastSent && now - lastSent < 1000) {
        return true;
      }
      recentMessages.current.set(key, now);
    }

    return false;
  }, []);

  const clearOldEntries = useCallback(() => {
    const now = Date.now();
    recentMessages.current.forEach((timestamp, key) => {
      if (now - timestamp > 5000) {
        recentMessages.current.delete(key);
      }
    });
  }, []);

  // Cleanup old entries periodically
  useEffect(() => {
    const interval = setInterval(clearOldEntries, 10000);
    return () => clearInterval(interval);
  }, [clearOldEntries]);

  return { isDuplicate };
};

export default {
  useDebounce,
  useThrottle,
  useScrollHandler,
  useBatchedUpdates,
  useMessageStatus,
  useIntersectionObserver,
  useTypingIndicator,
  useMessageDeduplication
};
