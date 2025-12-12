import React, { memo, useMemo, useCallback, useRef, useEffect, useState } from 'react';
import { Check, CheckCheck, Clock, AlertCircle, RotateCw, Copy as CopyIcon } from 'lucide-react';
import { getTextDirection } from '@/lib/detectRTL';
import MessageAttachment from './MessageAttachment';

// Message status icon - memoized
const MessageStatusIcon = memo(({ status }) => {
  switch (status) {
    case 'sending':
      return <Clock className="h-3 w-3 animate-pulse" />;
    case 'pending':
      return <Clock className="h-3 w-3 text-yellow-500" />;
    case 'error':
      return <AlertCircle className="h-3 w-3 text-red-500" />;
    case 'sent':
      return <Check className="h-3 w-3" />;
    case 'delivered':
      return <CheckCheck className="h-3 w-3" />;
    case 'seen':
      return <CheckCheck className="h-3 w-3 text-blue-400" />;
    default:
      return <Check className="h-3 w-3" />;
  }
});
MessageStatusIcon.displayName = 'MessageStatusIcon';

// Single message component - heavily memoized
const MessageBubble = memo(({ 
  message, 
  isOwn, 
  status,
  onCopy,
  onRetry,
  copiedId 
}) => {
  const content = message.content || '';
  const time = message.createdAt 
    ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';
  const hasAttachment = !!message.attachment;
  const isTextOnly = !hasAttachment && content.trim().length > 0;
  const textDirection = content ? getTextDirection(content) : 'ltr';
  const isError = status === 'error';
  const isPending = status === 'pending' || status === 'sending';
  const messageId = message._id || message.id;

  const handleCopy = useCallback(() => {
    onCopy?.(content, messageId);
  }, [content, messageId, onCopy]);

  const handleRetry = useCallback(() => {
    onRetry?.(message);
  }, [message, onRetry]);

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group`}>
      <div
        className={`
          relative max-w-[85%] sm:max-w-[70%] px-3 sm:px-4 py-2 rounded-2xl shadow-sm
          ${isOwn 
            ? 'bg-primary text-primary-foreground rounded-br-md' 
            : 'bg-muted rounded-bl-md'
          }
          ${isError ? 'opacity-70 ring-1 ring-red-500/50' : ''}
          ${isPending ? 'opacity-80' : ''}
          ${message.animate ? 'animate-in fade-in-0 slide-in-from-bottom-2 duration-200' : ''}
        `}
        dir={textDirection}
      >
        {/* Reply preview */}
        {message.replyTo && (
          <div className={`
            mb-2 p-2 rounded-lg text-xs border-l-2
            ${isOwn 
              ? 'bg-primary-foreground/10 border-primary-foreground/30' 
              : 'bg-background/50 border-primary/50'
            }
          `}>
            <p className="font-medium truncate opacity-80">
              {message.replyTo.sender?.username || 'Unknown'}
            </p>
            <p className="truncate opacity-60">
              {message.replyTo.content || (message.replyTo.attachment ? '📎 Attachment' : '')}
            </p>
          </div>
        )}

        {/* Attachment */}
        {hasAttachment && (
          <div className="mb-2">
            <MessageAttachment attachment={message.attachment} isOwn={isOwn} />
          </div>
        )}

        {/* Content */}
        {content && (
          <p className="text-sm sm:text-base break-words whitespace-pre-wrap leading-relaxed">
            {content}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-1.5 mt-1">
          {/* Copy button */}
          {isTextOnly && (
            <button
              type="button"
              onClick={handleCopy}
              className={`
                p-0.5 rounded opacity-0 group-hover:opacity-70 hover:opacity-100 
                focus:opacity-100 transition-opacity
                ${isOwn ? 'text-primary-foreground' : 'text-muted-foreground'}
              `}
              title="Copy"
            >
              {copiedId === messageId ? (
                <Check className="h-3 w-3" />
              ) : (
                <CopyIcon className="h-3 w-3" />
              )}
            </button>
          )}

          {/* Edited indicator */}
          {message.edited && (
            <span className={`text-[10px] ${isOwn ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
              edited
            </span>
          )}

          {/* Time */}
          <span className={`text-[11px] ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
            {time}
          </span>

          {/* Status */}
          {isOwn && (
            <span className={isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}>
              <MessageStatusIcon status={status} />
            </span>
          )}

          {/* Retry button */}
          {isError && (
            <button
              type="button"
              onClick={handleRetry}
              className="p-0.5 text-red-500 hover:text-red-400"
              title="Retry"
            >
              <RotateCw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison for better memoization
  return (
    prevProps.message._id === nextProps.message._id &&
    prevProps.message.content === nextProps.message.content &&
    prevProps.message.edited === nextProps.message.edited &&
    prevProps.message.animate === nextProps.message.animate &&
    prevProps.isOwn === nextProps.isOwn &&
    prevProps.status === nextProps.status &&
    prevProps.copiedId === nextProps.copiedId
  );
});
MessageBubble.displayName = 'MessageBubble';

// Date separator
const DateSeparator = memo(({ date }) => (
  <div className="flex items-center justify-center py-3">
    <div className="bg-muted/60 text-muted-foreground text-xs px-3 py-1 rounded-full">
      {date}
    </div>
  </div>
));
DateSeparator.displayName = 'DateSeparator';

// Main MessageList component
const MessageList = memo(({ 
  messages, 
  currentUserId, 
  otherUserId, 
  getMessageStatus,
  onCopy,
  onRetry,
  onLoadMore,
  hasMore,
  loadingMore,
  typingUsers = [],
  messagesEndRef,
  messagesContainerRef,
  messagesTopRef
}) => {
  const [copiedId, setCopiedId] = useState(null);
  const observerRef = useRef(null);

  // Handle copy with feedback
  const handleCopy = useCallback(async (text, id) => {
    if (!text) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
      onCopy?.(text, id);
    } catch (e) {
      console.error('Copy failed:', e);
    }
  }, [onCopy]);

  // Process messages with date separators
  const processedMessages = useMemo(() => {
    const items = [];
    let lastDate = null;

    messages.forEach((message, index) => {
      const messageDate = message.createdAt 
        ? new Date(message.createdAt).toLocaleDateString([], { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
          })
        : null;

      // Add date separator if date changed
      if (messageDate && messageDate !== lastDate) {
        items.push({ type: 'date', date: messageDate, key: `date-${messageDate}-${index}` });
        lastDate = messageDate;
      }

      // Determine if own message
      const senderId = message.sender?._id || message.sender?.id || message.sender;
      const isOwn = message.isOwn || (senderId && currentUserId && senderId.toString() === currentUserId.toString());
      
      // Get status
      const status = isOwn && getMessageStatus 
        ? getMessageStatus(message, currentUserId, otherUserId)
        : (message.status || 'sent');

      items.push({
        type: 'message',
        message,
        isOwn,
        status,
        key: message._id || message.id || `msg-${index}`
      });
    });

    return items;
  }, [messages, currentUserId, otherUserId, getMessageStatus]);

  // Intersection observer for infinite scroll
  useEffect(() => {
    if (!messagesTopRef?.current || !hasMore || loadingMore) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          onLoadMore?.();
        }
      },
      { threshold: 0.1 }
    );

    observerRef.current.observe(messagesTopRef.current);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [hasMore, loadingMore, onLoadMore]);

  return (
    <div 
      ref={messagesContainerRef}
      className="flex-1 overflow-y-auto overflow-x-hidden px-2 sm:px-4 py-2 scroll-smooth"
      style={{ overscrollBehavior: 'contain' }}
    >
      {/* Load more trigger */}
      <div ref={messagesTopRef} className="h-1" />

      {/* Loading indicator */}
      {loadingMore && (
        <div className="flex justify-center py-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            Loading older messages...
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="space-y-1">
        {processedMessages.map((item) => {
          if (item.type === 'date') {
            return <DateSeparator key={item.key} date={item.date} />;
          }

          return (
            <MessageBubble
              key={item.key}
              message={item.message}
              isOwn={item.isOwn}
              status={item.status}
              onCopy={handleCopy}
              onRetry={onRetry}
              copiedId={copiedId}
            />
          );
        })}
      </div>

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
          <div className="flex gap-1">
            <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <span>{typingUsers[0]?.username || 'Someone'} is typing...</span>
        </div>
      )}

      {/* Scroll anchor */}
      <div ref={messagesEndRef} className="h-1" />
    </div>
  );
});

MessageList.displayName = 'MessageList';

export default MessageList;
