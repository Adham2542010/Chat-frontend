import React, { memo, useMemo, useCallback, useRef, useEffect, useState } from 'react';
import { VariableSizeList as List } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import { toAbsoluteUrl } from '@/services/api';
import { getTextDirection } from '@/lib/detectRTL';
import { Check, CheckCheck, Clock, AlertCircle, RotateCw, Reply, Copy as CopyIcon } from 'lucide-react';
import MessageAttachment from './MessageAttachment';

// Estimated row heights for different message types
const ESTIMATED_ROW_HEIGHT = 80;
const MIN_ROW_HEIGHT = 50;
const MAX_ROW_HEIGHT = 500;

// Message status icon component
const MessageStatusIcon = memo(({ status }) => {
  switch (status) {
    case 'sending':
      return <Clock className="h-3 w-3 text-primary-foreground/60 animate-pulse" />;
    case 'pending':
      return <Clock className="h-3 w-3 text-yellow-500" />;
    case 'error':
      return <AlertCircle className="h-3 w-3 text-red-500" />;
    case 'sent':
      return <Check className="h-3 w-3 text-primary-foreground/80" />;
    case 'delivered':
      return <CheckCheck className="h-3 w-3 text-primary-foreground/80" />;
    case 'seen':
      return <CheckCheck className="h-3 w-3 text-blue-400" />;
    default:
      return <Check className="h-3 w-3 text-primary-foreground/80" />;
  }
});
MessageStatusIcon.displayName = 'MessageStatusIcon';

// Individual message row component
const MessageRow = memo(({ 
  message, 
  isOwn, 
  currentUserId,
  onCopy,
  onReply,
  onRetry,
  copiedId,
  style,
  setRowHeight,
  index
}) => {
  const rowRef = useRef(null);
  const content = message.content || '';
  const time = message.createdAt 
    ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';
  const status = message.status || 'sent';
  const hasAttachment = !!message.attachment;
  const isTextOnly = !hasAttachment && content.trim().length > 0;
  const textDirection = getTextDirection(content);
  const isError = status === 'error';
  const isPending = status === 'pending' || status === 'sending';

  // Measure row height after render
  useEffect(() => {
    if (rowRef.current) {
      const height = rowRef.current.getBoundingClientRect().height;
      setRowHeight(index, Math.max(MIN_ROW_HEIGHT, Math.min(height + 8, MAX_ROW_HEIGHT)));
    }
  }, [content, hasAttachment, index, setRowHeight]);

  const handleCopy = useCallback(() => {
    onCopy?.(content, message._id || message.id);
  }, [content, message._id, message.id, onCopy]);

  const handleReply = useCallback(() => {
    onReply?.(message);
  }, [message, onReply]);

  const handleRetry = useCallback(() => {
    onRetry?.(message);
  }, [message, onRetry]);

  return (
    <div style={style} className="px-2 sm:px-4">
      <div ref={rowRef} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} py-1`}>
        <div
          className={`
            relative max-w-[85%] sm:max-w-[70%] px-3 sm:px-4 py-2 rounded-2xl shadow-sm
            ${isOwn ? 'bg-primary text-primary-foreground' : 'bg-muted'}
            ${isError ? 'opacity-70 border border-red-500/50' : ''}
            ${isPending ? 'opacity-80' : ''}
            ${message.animate ? 'animate-message-in' : ''}
          `}
          dir={textDirection}
        >
          {/* Reply preview */}
          {message.replyTo && (
            <div className={`
              mb-2 p-2 rounded-lg text-xs border-l-2
              ${isOwn ? 'bg-primary-foreground/10 border-primary-foreground/30' : 'bg-background/50 border-primary/50'}
            `}>
              <p className="font-medium truncate">
                {message.replyTo.sender?.username || 'Unknown'}
              </p>
              <p className="truncate opacity-80">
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

          {/* Footer with time and status */}
          <div className="flex items-center justify-end gap-2 mt-1">
            {/* Copy button for text messages */}
            {isTextOnly && (
              <button
                type="button"
                onClick={handleCopy}
                className={`
                  text-xs px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 
                  hover:opacity-100 focus:opacity-100 transition-opacity
                  ${isOwn ? 'text-primary-foreground/70 hover:text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}
                `}
              >
                {copiedId === (message._id || message.id) ? (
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

            {/* Status for own messages */}
            {isOwn && <MessageStatusIcon status={status} />}

            {/* Retry button for failed messages */}
            {isError && (
              <button
                type="button"
                onClick={handleRetry}
                className="text-red-500 hover:text-red-400 p-1"
                title="Retry sending"
              >
                <RotateCw className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
MessageRow.displayName = 'MessageRow';

// Date separator component
const DateSeparator = memo(({ date, style }) => (
  <div style={style} className="flex items-center justify-center py-2 px-4">
    <div className="bg-muted/50 text-muted-foreground text-xs px-3 py-1 rounded-full">
      {date}
    </div>
  </div>
));
DateSeparator.displayName = 'DateSeparator';

// Main virtualized message list
const VirtualizedMessageList = memo(({
  messages,
  currentUserId,
  otherUserId,
  getMessageStatus,
  onCopy,
  onReply,
  onRetry,
  onLoadMore,
  hasMore,
  loadingMore,
  typingUsers = [],
  copiedId
}) => {
  const listRef = useRef(null);
  const rowHeights = useRef({});
  const [isAtBottom, setIsAtBottom] = useState(true);
  const prevMessagesLength = useRef(messages.length);

  // Process messages with date separators
  const processedItems = useMemo(() => {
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
        items.push({ type: 'date', date: messageDate, id: `date-${messageDate}-${index}` });
        lastDate = messageDate;
      }

      // Add message
      const senderId = message.sender?._id || message.sender?.id || message.sender;
      const isOwn = message.isOwn || (senderId && currentUserId && senderId.toString() === currentUserId.toString());
      const status = isOwn && getMessageStatus 
        ? getMessageStatus(message, currentUserId, otherUserId)
        : (message.status || 'sent');

      items.push({
        type: 'message',
        message: { ...message, status },
        isOwn,
        id: message._id || message.id || `msg-${index}`
      });
    });

    return items;
  }, [messages, currentUserId, otherUserId, getMessageStatus]);

  // Get row height
  const getRowHeight = useCallback((index) => {
    return rowHeights.current[index] || ESTIMATED_ROW_HEIGHT;
  }, []);

  // Set row height after measurement
  const setRowHeight = useCallback((index, height) => {
    if (rowHeights.current[index] !== height) {
      rowHeights.current[index] = height;
      if (listRef.current) {
        listRef.current.resetAfterIndex(index);
      }
    }
  }, []);

  // Scroll to bottom
  const scrollToBottom = useCallback((behavior = 'auto') => {
    if (listRef.current && processedItems.length > 0) {
      listRef.current.scrollToItem(processedItems.length - 1, 'end');
    }
  }, [processedItems.length]);

  // Handle scroll
  const handleScroll = useCallback(({ scrollOffset, scrollUpdateWasRequested }) => {
    if (listRef.current) {
      const { scrollHeight, clientHeight } = listRef.current._outerRef || {};
      if (scrollHeight && clientHeight) {
        const atBottom = scrollHeight - scrollOffset - clientHeight < 100;
        setIsAtBottom(atBottom);

        // Load more when near top
        if (scrollOffset < 200 && hasMore && !loadingMore && !scrollUpdateWasRequested) {
          onLoadMore?.();
        }
      }
    }
  }, [hasMore, loadingMore, onLoadMore]);

  // Auto-scroll to bottom on new messages (if already at bottom)
  useEffect(() => {
    if (messages.length > prevMessagesLength.current && isAtBottom) {
      scrollToBottom();
    }
    prevMessagesLength.current = messages.length;
  }, [messages.length, isAtBottom, scrollToBottom]);

  // Initial scroll to bottom
  useEffect(() => {
    const timer = setTimeout(() => scrollToBottom(), 100);
    return () => clearTimeout(timer);
  }, []);

  // Row renderer
  const Row = useCallback(({ index, style }) => {
    const item = processedItems[index];

    if (item.type === 'date') {
      return <DateSeparator date={item.date} style={style} />;
    }

    return (
      <MessageRow
        message={item.message}
        isOwn={item.isOwn}
        currentUserId={currentUserId}
        onCopy={onCopy}
        onReply={onReply}
        onRetry={onRetry}
        copiedId={copiedId}
        style={style}
        setRowHeight={setRowHeight}
        index={index}
      />
    );
  }, [processedItems, currentUserId, onCopy, onReply, onRetry, copiedId, setRowHeight]);

  return (
    <div className="flex-1 relative">
      {/* Loading indicator for older messages */}
      {loadingMore && (
        <div className="absolute top-0 left-0 right-0 z-10 flex justify-center py-2">
          <div className="bg-muted/80 backdrop-blur-sm text-muted-foreground text-xs px-3 py-1.5 rounded-full flex items-center gap-2">
            <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            Loading...
          </div>
        </div>
      )}

      <AutoSizer>
        {({ height, width }) => (
          <List
            ref={listRef}
            height={height}
            width={width}
            itemCount={processedItems.length}
            itemSize={getRowHeight}
            estimatedItemSize={ESTIMATED_ROW_HEIGHT}
            onScroll={handleScroll}
            overscanCount={5}
            className="scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent"
          >
            {Row}
          </List>
        )}
      </AutoSizer>

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="absolute bottom-0 left-0 right-0 px-4 py-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span>{typingUsers[0]?.username || 'Someone'} is typing...</span>
          </div>
        </div>
      )}

      {/* Scroll to bottom button */}
      {!isAtBottom && (
        <button
          onClick={() => scrollToBottom('smooth')}
          className="absolute bottom-4 right-4 bg-primary text-primary-foreground p-2 rounded-full shadow-lg hover:bg-primary/90 transition-all"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </button>
      )}
    </div>
  );
});

VirtualizedMessageList.displayName = 'VirtualizedMessageList';

export default VirtualizedMessageList;
