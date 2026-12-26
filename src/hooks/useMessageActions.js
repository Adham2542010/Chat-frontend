import { useCallback } from 'react';

// Optimistic delete/edit with rollback for failed operations.
export const useMessageActions = (ctx) => {
  const {
  messages,
  conversation,
  socket,
  isConnected,
  setMessages,
  setConversations,
  optimisticStatesRef,
  pendingActionsRef,
  actionQueueRef,
  messageVersionsRef,
  setDeleteDialogOpen,
  setMessageToDelete,
  api,
  updateMessage,
  generateRequestId,
  } = ctx;

  // Rollback function for failed operations
  const rollbackMessageDelete = useCallback((messageId, originalState) => {
    if (originalState) {
      setMessages(prev => {
        // Check if message already exists (from server sync)
        const exists = prev.some(msg => msg._id === messageId);
        if (!exists) {
          return [...prev, originalState].sort((a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt)
          );
        }
        return prev;
      });
    }
  }, []);

  const handleMessageDelete = useCallback((messageId, newLastMessageFromServer = null) => {
    // Optimistically remove from UI
    setMessages(prev => prev.filter(msg => msg._id !== messageId));

    // Update conversations list - find the new last message for this conversation
    setConversations(prev => {
      return prev.map(conv => {
        if (conv._id === conversation?._id) {
          // Use provided newLastMessage or find from remaining messages
          const newLastMessage = newLastMessageFromServer || (() => {
            const remainingMessages = messages.filter(msg =>
              msg.conversation === conv._id && msg._id !== messageId
            );
            return remainingMessages.length > 0
              ? remainingMessages.reduce((latest, current) => {
                return new Date(current.createdAt) > new Date(latest.createdAt) ? current : latest;
              })
              : null;
          })();

          return {
            ...conv,
            lastMessage: newLastMessage,
            updatedAt: newLastMessage ? new Date(newLastMessage.createdAt) : new Date()
          };
        }
        return conv;
      });
    });
  }, [conversation?._id, messages]);

  // Optimistic delete with instant UI update
  const deleteMessage = useCallback(async (messageId) => {
    if (!messageId || !conversation?._id) return;

    // Find the message to store original state for rollback
    const messageToDelete = messages.find(msg => msg._id === messageId);
    if (!messageToDelete) return;

    // Store original state for potential rollback
    optimisticStatesRef.current.set(messageId, { ...messageToDelete });

    // INSTANT UI UPDATE - Remove message immediately
    handleMessageDelete(messageId);

    const requestId = generateRequestId();
    const action = {
      type: 'delete',
      messageId,
      requestId,
      conversationId: conversation._id,
      timestamp: Date.now()
    };

    // Track pending action
    pendingActionsRef.current.set(requestId, action);

    try {
      // Send delete request via socket (preferred for real-time)
      if (socket && isConnected) {
        socket.emit('delete_message', {
          messageId,
          conversationId: conversation._id,
          requestId
        });
      } else {
        // Fallback to REST API if socket not available
        try {
          await api.delete(`/messages/${messageId}`);
          // Success - remove from pending
          pendingActionsRef.current.delete(requestId);
          optimisticStatesRef.current.delete(messageId);
        } catch (apiError) {
          // Queue for retry if offline
          actionQueueRef.current.push(action);
          throw apiError;
        }
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('❌ Error deleting message:', error);
      }
      // Rollback on error
      rollbackMessageDelete(messageId, optimisticStatesRef.current.get(messageId));
      optimisticStatesRef.current.delete(messageId);
      pendingActionsRef.current.delete(requestId);

      // Show error dialog
      setDeleteDialogOpen(true);
      setMessageToDelete({
        id: messageId,
        error: 'Failed to delete message: ' + (error.response?.data?.message || error.message)
      });
    }
  }, [conversation?._id, socket, isConnected, messages, handleMessageDelete, rollbackMessageDelete]);

  // Optimistic edit with instant UI update
  const saveEditMessage = useCallback(async (messageId, newContent) => {
    if (!messageId || !conversation?._id || !newContent || !newContent.trim()) return;

    // Find the message to store original state for rollback
    const messageToEdit = messages.find(msg => msg._id === messageId);
    if (!messageToEdit) return;

    // Store original state for potential rollback
    optimisticStatesRef.current.set(messageId, { ...messageToEdit });

    // Get current version for conflict detection
    const currentVersion = messageVersionsRef.current.get(messageId) || messageToEdit.version || 1;

    // INSTANT UI UPDATE - Update message content immediately
    setMessages(prev => prev.map(m => {
      if (m._id === messageId) {
        return {
          ...m,
          content: newContent.trim(),
          edited: true,
          editedAt: new Date(),
          isOptimistic: true,
          isSaving: true
        };
      }
      return m;
    }));

    // Update conversations list if this is the last message
    setConversations(prev => prev.map(c => {
      if (c._id === conversation?._id && c.lastMessage && c.lastMessage._id === messageId) {
        return {
          ...c,
          lastMessage: {
            ...c.lastMessage,
            content: newContent.trim(),
            edited: true,
            editedAt: new Date()
          },
          updatedAt: new Date()
        };
      }
      return c;
    }));

    const requestId = generateRequestId();
    const action = {
      type: 'edit',
      messageId,
      requestId,
      conversationId: conversation._id,
      content: newContent.trim(),
      version: currentVersion,
      timestamp: Date.now()
    };

    // Track pending action
    pendingActionsRef.current.set(requestId, action);

    try {
      // Send edit request via socket (preferred for real-time)
      if (socket && isConnected) {
        socket.emit('edit_message', {
          messageId,
          conversationId: conversation._id,
          content: newContent.trim(),
          version: currentVersion,
          requestId
        });
      } else {
        // Fallback to REST API if socket not available
        try {
          const updated = await updateMessage(messageId, newContent.trim());
          // Success - update with server response
          setMessages(prev => prev.map(m =>
            m._id === messageId ? { ...m, ...updated, isOptimistic: false, isSaving: false } : m
          ));

          if (updated.version) {
            messageVersionsRef.current.set(messageId, updated.version);
          }

          // Clean up
          pendingActionsRef.current.delete(requestId);
          optimisticStatesRef.current.delete(messageId);
        } catch (apiError) {
          // Queue for retry if offline
          actionQueueRef.current.push(action);
          throw apiError;
        }
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('❌ Error editing message:', error);
      }

      // Rollback on error
      const originalState = optimisticStatesRef.current.get(messageId);
      if (originalState) {
        setMessages(prev => prev.map(m =>
          m._id === messageId ? { ...originalState, isOptimistic: false, isSaving: false } : m
        ));
      }
      optimisticStatesRef.current.delete(messageId);
      pendingActionsRef.current.delete(requestId);

      // Show error (could be enhanced with toast notification)
      console.error('Failed to edit message:', error);
    }
  }, [conversation?._id, socket, isConnected, messages]);

  // New function to handle delete confirmation
  const confirmDelete = (messageId) => {
    setMessageToDelete({ id: messageId, error: null });
    setDeleteDialogOpen(true);
  };
  return {
    rollbackMessageDelete,
    handleMessageDelete,
    deleteMessage,
    saveEditMessage,
    confirmDelete,
  };
};
