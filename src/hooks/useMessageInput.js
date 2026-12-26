import React from 'react';

// Message send / typing / load-older logic (instant optimistic send without locking the input).
export const useMessageInput = (ctx) => {
  const {
    newMessage,
    setNewMessage,
    replyingTo,
    setReplyingTo,
    isCurrentUserBlockingSelected,
    isFriendWithSelected = true,
    setInputDirection,
    isRecording,
    sentMessageIdsRef,
    temporaryMessagesRef,
    pendingMessagesRef,
    setMessages,
    setPendingOwnScroll,
    scrollToBottom,
    api,
    socket,
    isConnected,
    conversation,
    user,
    generateTempId,
    updateConversationsList,
    textareaRef,
    loadingOlderMessages,
    setLoadingOlderMessages,
    hasMoreMessages,
    setHasMoreMessages,
    messageVersionsRef,
    messages,
    typingStartTimerRef,
    typingIdleTimerRef,
    onToast,
  } = ctx;

  const sendMessage = async () => {
    const messageContent = newMessage.trim();
    if (!messageContent || !conversation) return;
    if (isCurrentUserBlockingSelected()) return;
    const isGroup = conversation?.isGroup === true || !!conversation?.groupName;
    if (!isGroup && isFriendWithSelected === false) return;

    const replyToId = replyingTo?._id || replyingTo?.id || null;
    const currentUserId = user?.id || user?._id;
    const convId = conversation._id;

    // Real duplicate-send guard (prevents accidental double Enter within 450ms)
    const messageKey = `${convId}:${messageContent}:${replyToId || 'none'}`;
    if (sentMessageIdsRef.current.has(messageKey)) {
      return;
    }
    sentMessageIdsRef.current.add(messageKey);
    setTimeout(() => sentMessageIdsRef.current.delete(messageKey), 450);

    // Clear composer immediately for instant, fluid chat feel
    const replySnapshot = replyingTo;
    setNewMessage('');
    setInputDirection('ltr');
    setReplyingTo(null);
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      textarea.style.height = 'auto';
      textarea.style.overflowY = 'hidden';
      requestAnimationFrame(() => textarea.focus());
    }

    const tempId = generateTempId();
    const createdAt = new Date().toISOString();
    const tempMessage = {
      _id: tempId,
      id: tempId,
      content: messageContent,
      sender:
        typeof user === 'object'
          ? {
              _id: currentUserId,
              id: currentUserId,
              username: user.username,
              displayName: user.displayName,
              profilePic: user.profilePic,
              avatarDecoration: user.avatarDecoration,
            }
          : currentUserId,
      conversation: convId,
      replyTo: replySnapshot || replyToId || undefined,
      status: socket && isConnected ? 'sending' : 'pending',
      isTemporary: true,
      createdAt,
      animate: true,
    };

    try {
      if (socket && isConnected) {
        temporaryMessagesRef.current.set(tempId, {
          content: messageContent,
          timestamp: Date.now(),
          replyTo: replyToId,
          messageKey,
        });

        // Safety timeout: mark as error if never acknowledged within 45s
        setTimeout(() => {
          const tempData = temporaryMessagesRef.current.get(tempId);
          if (tempData && !tempData.acked) {
            setMessages((prev) =>
              prev.map((m) =>
                (m._id || m.id) === tempId && m.isTemporary && m.status === 'sending'
                  ? { ...m, status: 'error', error: 'Message timed out — tap retry' }
                  : m
              )
            );
          }
        }, 45000);

        setMessages((prev) => [...prev, tempMessage]);
        setPendingOwnScroll(true);
        requestAnimationFrame(() => scrollToBottom('smooth'));

        socket.emit(
          'send_message',
          {
            conversationId: convId,
            content: messageContent,
            replyTo: replyToId || undefined,
          },
          (ack) => {
            try {
              if (ack?.error) {
                setMessages((prev) =>
                  prev.map((m) =>
                    (m._id || m.id) === tempId && m.isTemporary
                      ? { ...m, status: 'error', error: ack.error }
                      : m
                  )
                );
                onToast?.(ack.error, { variant: 'error' });
                return;
              }
              const serverId = ack?.message?._id || ack?.messageId;
              if (serverId) {
                const existing = temporaryMessagesRef.current.get(tempId) || {};
                temporaryMessagesRef.current.set(tempId, {
                  ...existing,
                  serverMessageId: serverId,
                  acked: true,
                });
              }
              setMessages((prev) =>
                prev.map((m) =>
                  (m._id || m.id) === tempId && m.isTemporary && (m.status === 'sending' || !m.status)
                    ? { ...m, status: 'sent' }
                    : m
                )
              );
            } catch {
              /* ignore */
            }
          }
        );
      } else {
        // Offline queue + REST fallback
        const queueEntry = {
          tempId,
          content: messageContent,
          replyTo: replyToId,
          conversationId: convId,
          timestamp: Date.now(),
        };
        pendingMessagesRef.current.push(queueEntry);
        setMessages((prev) => [...prev, tempMessage]);
        requestAnimationFrame(() => scrollToBottom('smooth'));

        try {
          const response = await api.post('/messages', {
            conversationId: convId,
            content: messageContent,
            replyTo: replyToId || undefined,
          });
          setMessages((prev) =>
            prev.map((m) => ((m._id || m.id) === tempId ? { ...response.data, animate: true } : m))
          );
          updateConversationsList(convId, response.data);
          pendingMessagesRef.current = pendingMessagesRef.current.filter((p) => p.tempId !== tempId);
        } catch (apiError) {
          if (apiError?.response?.status === 403) {
            setMessages((prev) =>
              prev.map((m) =>
                (m._id || m.id) === tempId
                  ? { ...m, status: 'error', error: apiError.response?.data?.message || "Can't send message" }
                  : m
              )
            );
            pendingMessagesRef.current = pendingMessagesRef.current.filter((p) => p.tempId !== tempId);
            onToast?.(apiError.response?.data?.message || "You can't message this user", { variant: 'error' });
          }
        }
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error sending message:', error);
      }
      onToast?.('Failed to send message', { variant: 'error' });
    }
  };

  const handleTypingStop = React.useCallback(() => {
    if (!socket || !conversation?._id) return;
    if (typingIdleTimerRef.current) {
      clearTimeout(typingIdleTimerRef.current);
      typingIdleTimerRef.current = null;
    }
    socket.emit('typing_stop', conversation._id);
  }, [socket, conversation?._id, typingIdleTimerRef]);

  const handleTypingStart = React.useCallback(() => {
    if (!socket || !conversation?._id) return;
    if (!typingStartTimerRef.current) {
      socket.emit('typing_start', conversation._id);
      typingStartTimerRef.current = setTimeout(() => {
        typingStartTimerRef.current = null;
      }, 300);
    }
    if (typingIdleTimerRef.current) clearTimeout(typingIdleTimerRef.current);
    typingIdleTimerRef.current = setTimeout(() => {
      handleTypingStop();
    }, 1500);
  }, [socket, conversation?._id, handleTypingStop, typingStartTimerRef, typingIdleTimerRef]);

  const oldestMessageRef = React.useRef(null);

  React.useEffect(() => {
    if (messages.length > 0) {
      oldestMessageRef.current = messages[0];
    }
  }, [messages]);

  const loadOlderMessages = React.useCallback(async () => {
    if (!conversation?._id || loadingOlderMessages || !hasMoreMessages) return;

    const oldestMessage = oldestMessageRef.current;
    if (!oldestMessage?.createdAt) return;

    setLoadingOlderMessages(true);

    try {
      const beforeDate = new Date(oldestMessage.createdAt).toISOString();
      const response = await api.get(`/messages/${conversation._id}?limit=50&beforeDate=${beforeDate}`);

      const newMessages = response.data.messages || response.data;
      const hasMore = response.data.hasMore !== undefined ? response.data.hasMore : false;

      if (Array.isArray(newMessages) && newMessages.length > 0) {
        const olderMessages = newMessages.map((msg) => ({ ...msg, animate: false }));

        olderMessages.forEach((msg) => {
          if (msg.version) {
            messageVersionsRef.current.set(msg._id, msg.version);
          }
        });

        setHasMoreMessages(hasMore);
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => (m._id || m.id)?.toString()));
          const deduped = olderMessages.filter((m) => !existingIds.has((m._id || m.id)?.toString()));
          return [...deduped, ...prev];
        });
      } else {
        setHasMoreMessages(false);
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error loading older messages:', error);
      }
    } finally {
      setLoadingOlderMessages(false);
    }
  }, [
    conversation?._id,
    loadingOlderMessages,
    hasMoreMessages,
    api,
    messageVersionsRef,
    setHasMoreMessages,
    setLoadingOlderMessages,
    setMessages,
  ]);

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (isRecording) return;
    try {
      handleTypingStop();
    } catch {
      /* ignore */
    }
    sendMessage();
  };

  return {
    sendMessage,
    handleTypingStart,
    handleTypingStop,
    loadOlderMessages,
    handleSubmit,
  };
};
