import React, { memo, useMemo, useCallback, useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { VariableSizeList as List } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import { toAbsoluteUrl } from '@/services/api';
import { getTextDirection } from '@/lib/detectRTL';
import { 
  Check, CheckCheck, Clock, AlertCircle, RotateCw, Reply, 
  Copy as CopyIcon, MoreVertical, Pencil, Trash2 
} from 'lucide-react';
import MessageAttachment from './MessageAttachment';
import AvatarDecoration from './AvatarDecoration';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { useTranslation } from 'react-i18next';

// Constants
const ESTIMATED_ROW_HEIGHT = 72;
const MIN_ROW_HEIGHT = 40;
const MAX_ROW_HEIGHT = 600;
const OVERSCAN_COUNT = 10;

// Message status helper
const getStatusText = (status, t) => {
  switch (status) {
    case 'seen': return t('chat.seen');
    case 'delivered': return t('chat.delivered');
    case 'sent': return t('chat.sent');
    case 'sending': return t('chat.sending');
    case 'pending': return t('chat.pending');
    case 'error': return t('chat.failed');
    default: return '';
  }
};

// System message component
const SystemMessage = memo(({ message, style }) => (
  <div style={style} className="flex justify-center my-2 px-4">
    <div className="px-3 py-1.5 rounded-full bg-muted/50 text-muted-foreground text-xs sm:text-sm text-center max-w-[80%]">
      {message.content}
    </div>
  </div>
));
SystemMessage.displayName = 'SystemMessage';

// Avatar component for message grouping
const MessageAvatar = memo(({ user, isLastInGroup, isOwn }) => {
  if (isOwn || !isLastInGroup) {
    return <div className="flex-shrink-0" style={{ width: '44px', height: '44px' }} />;
  }

  return (
    <div 
      className="relative flex-shrink-0 self-end flex items-center justify-center translate-y-2"
      style={{ width: '44px', height: '44px' }}
    >
      {user?.avatarDecoration && (
        <AvatarDecoration decorationId={user.avatarDecoration} size="sm" />
      )}
      <div className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
        {user?.profilePic ? (
          <img
            src={toAbsoluteUrl(user.profilePic)}
            alt={user.username || 'User'}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <span className="text-xs font-semibold text-primary">
            {(user?.displayName?.charAt(0) || user?.username?.charAt(0) || 'U').toUpperCase()}
          </span>
        )}
      </div>
    </div>
  );
});
MessageAvatar.displayName = 'MessageAvatar';

// Reply preview inside message
const ReplyPreview = memo(({ replyTo, isOwn, messages, currentUserId }) => {
  let replyData = replyTo;
  
  // If replyTo is just an ID, find the message
  if (typeof replyData === 'string' || (replyData && !replyData.content && !replyData.sender)) {
    const replyId = typeof replyData === 'string' ? replyData : (replyData._id || replyData.id);
    if (replyId) {
      const found = messages.find(m => (m._id || m.id)?.toString() === replyId.toString());
      if (found) replyData = found;
      else return null;
    }
  }

  if (!replyData || typeof replyData !== 'object') return null;
  if (!replyData.content && !replyData.attachment) return null;

  const replySender = typeof replyData.sender === 'object' ? replyData.sender : null;
  const replySenderId = replySender?._id || replySender?.id || (typeof replyData.sender === 'string' ? replyData.sender : null);
  const isReplySelf = replySenderId && currentUserId && replySenderId.toString() === currentUserId.toString();

  return (
    <div className={`mb-2 pb-2 pt-1.5 px-2 rounded-lg border-l-2 ${
      isOwn 
        ? 'border-primary-foreground/30 bg-muted/50 dark:bg-muted/30' 
        : 'border-muted-foreground/30 bg-muted/50 dark:bg-muted/30'
    } text-xs`}>
      <div className="flex items-center gap-1 mb-1">
        <Reply className={`h-3 w-3 ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`} />
        <span className={`font-medium ${isOwn ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
          {isReplySelf ? 'You' : (replySender?.displayName || replySender?.username || 'Unknown')}
        </span>
      </div>
      <p
        dir={replyData.content ? getTextDirection(replyData.content) : 'ltr'}
        className={`truncate ${isOwn ? 'text-primary-foreground/60' : 'text-muted-foreground/70'}`}
      >
        {replyData.attachment ? `📎 ${replyData.attachment.fileType || 'File'}` : (replyData.content || 'No content')}
      </p>
    </div>
  );
});
ReplyPreview.displayName = 'ReplyPreview';


// Message row component - the core of virtualization
const MessageRow = memo(({ 
  data,
  index,
  style,
  setRowHeight
}) => {
  const {
    items,
    currentUserId,
    messages,
    isRTL,
    focusedMessageId,
    setFocusedMessageId,
    editingMessageId,
    setEditingMessageId,
    editingContent,
    setEditingContent,
    copiedMessageId,
    draggingMessage,
    dragOffset,
    dragThreshold,
    handleDragStart,
    handleCopyMessage,
    setReplyingTo,
    saveEditMessage,
    confirmDelete,
    deleteMessage,
    setIsImagePreviewOpen,
    getMessageStatus,
    selectedUser,
    selectedGroup,
    socket,
    isConnected,
    setMessages,
    temporaryMessagesRef,
    conversation,
    t
  } = data;

  const rowRef = useRef(null);
  const item = items[index];

  // Measure and report height
  useEffect(() => {
    if (rowRef.current && setRowHeight) {
      const height = rowRef.current.getBoundingClientRect().height;
      const clampedHeight = Math.max(MIN_ROW_HEIGHT, Math.min(height + 8, MAX_ROW_HEIGHT));
      setRowHeight(index, clampedHeight);
    }
  }, [index, setRowHeight, item]);

  if (!item) return null;

  // System message
  if (item.type === 'system') {
    return (
      <div style={style}>
        <div ref={rowRef}>
          <SystemMessage message={item.message} />
        </div>
      </div>
    );
  }

  // Skip batched images (handled by first in batch)
  if (item.skip) {
    return <div style={{ ...style, height: 0 }} />;
  }

  const { message, isOwn, isLastInGroup, senderUser } = item;
  const messageId = message._id || message.id;
  const hasContent = message.content && message.content.trim();
  const isFileOnlyMessage = message.attachment && !hasContent;
  const isImageOnlyMessage = isFileOnlyMessage && message.attachment?.fileType === 'image';
  const isBatchImage = isImageOnlyMessage && message.attachment?.batchId && message.attachment?.batchTotal > 1;
  
  const isDragging = draggingMessage === messageId;
  const dragProgress = Math.min(dragOffset / dragThreshold, 1);
  const isFocused = focusedMessageId === messageId;

  // Status for own messages
  const otherUserId = selectedUser?._id || selectedGroup?._id;
  const statusText = isOwn ? getMessageStatus?.(message, currentUserId, otherUserId) : null;

  return (
    <div style={style}>
      <div ref={rowRef} className="px-2 sm:px-4 py-0.5">
        <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group items-end gap-2 ${!isOwn && isLastInGroup ? 'pb-3' : ''} overflow-visible`}>
          {/* Avatar */}
          {!isOwn && (
            <MessageAvatar user={senderUser} isLastInGroup={isLastInGroup} isOwn={isOwn} />
          )}

          {/* Message column */}
          <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
            {/* Message row with options */}
            <div className={`flex items-center gap-1 ${isOwn ? 'flex-row' : 'flex-row-reverse'}`}>
              {/* Dropdown menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align={isOwn ? 'end' : 'start'} className="min-w-40 z-[200]">
                  {/* Copy */}
                  {!message.attachment && hasContent && (
                    <DropdownMenuItem onClick={() => handleCopyMessage(message.content, messageId)} className="cursor-pointer">
                      {copiedMessageId === messageId ? <Check className="h-4 w-4 mr-2 text-green-600" /> : <CopyIcon className="h-4 w-4 mr-2" />}
                      {copiedMessageId === messageId ? t('chat.copied') : t('chat.copy')}
                    </DropdownMenuItem>
                  )}
                  {/* Reply */}
                  <DropdownMenuItem onClick={() => setReplyingTo(message)} className="cursor-pointer">
                    <Reply className="h-4 w-4 mr-2" />
                    {t('chat.reply')}
                  </DropdownMenuItem>
                  {/* Edit */}
                  {isOwn && !message.attachment && hasContent && !message.isDeleted && (
                    <DropdownMenuItem onClick={() => {
                      setEditingMessageId(messageId);
                      setEditingContent(message.content || '');
                    }} className="cursor-pointer">
                      <Pencil className="h-4 w-4 mr-2" />
                      {t('chat.edit')}
                    </DropdownMenuItem>
                  )}
                  {/* Delete */}
                  {isOwn && (
                    <DropdownMenuItem onClick={() => confirmDelete(messageId)} className="text-destructive cursor-pointer">
                      <Trash2 className="h-4 w-4 mr-2" />
                      {t('chat.delete')}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Message bubble */}
              <div
                className={`relative cursor-pointer overflow-visible ${
                  isBatchImage ? 'min-w-[140px] sm:min-w-[200px]' : (isFileOnlyMessage ? 'max-w-[150px] sm:max-w-[220px]' : 'max-w-[80%] sm:max-w-md')
                } ${isImageOnlyMessage 
                  ? 'bg-transparent p-0 shadow-none' 
                  : `rounded-2xl shadow-sm ${isOwn
                    ? `message-own ${isLastInGroup ? 'rounded-br-md' : ''}`
                    : `message-other ${isLastInGroup ? 'rounded-bl-md' : ''}`
                  } ${isFileOnlyMessage ? 'p-1' : 'px-3 py-2'}`
                } ${isDragging ? 'select-none' : 'transition-all duration-200'
                } ${isFocused ? 'brightness-90' : ''}`}
                style={isDragging ? {
                  transform: `translate3d(${isRTL ? (isOwn ? dragOffset : -dragOffset) : (isOwn ? -dragOffset : dragOffset)}px, 0, 0)`,
                  willChange: 'transform',
                } : {}}
                onPointerDown={(e) => handleDragStart?.(e, message, isOwn)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (e.target.closest('[data-image-stack]')) return;
                  setFocusedMessageId(isFocused ? null : messageId);
                }}
              >
                {/* Drag indicator */}
                {isDragging && dragOffset > 8 && (
                  <div
                    className={`absolute top-1/2 ${isRTL ? (isOwn ? 'left-full ml-2' : 'right-full mr-2') : (isOwn ? 'right-full mr-2' : 'left-full ml-2')} flex items-center justify-center pointer-events-none`}
                    style={{ opacity: Math.min(dragProgress * 1.5, 1), transform: `translateY(-50%) scale(${0.6 + dragProgress * 0.4})` }}
                  >
                    <div className={`rounded-full p-2 ${isOwn ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'} shadow-lg ${dragProgress >= 1 ? 'ring-2 ring-primary/50' : ''}`}>
                      <Reply className="h-4 w-4" />
                    </div>
                  </div>
                )}

                {/* Reply preview */}
                {message.replyTo && (
                  <ReplyPreview replyTo={message.replyTo} isOwn={isOwn} messages={messages} currentUserId={currentUserId} />
                )}

                {/* Content or edit mode */}
                {!isFileOnlyMessage && (
                  editingMessageId === messageId ? (
                    <div className="space-y-2">
                      <textarea
                        value={editingContent}
                        dir={getTextDirection(editingContent)}
                        onChange={(e) => setEditingContent(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            if (editingContent.trim()) {
                              saveEditMessage(messageId, editingContent.trim());
                              setEditingMessageId(null);
                              setEditingContent('');
                            }
                          } else if (e.key === 'Escape') {
                            setEditingMessageId(null);
                            setEditingContent('');
                          }
                        }}
                        autoFocus
                        className="text-sm w-full resize-none whitespace-pre-wrap bg-transparent outline-none"
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <Button size="sm" className="h-8" onClick={() => {
                          if (editingContent.trim()) {
                            saveEditMessage(messageId, editingContent.trim());
                            setEditingMessageId(null);
                            setEditingContent('');
                          }
                        }}>Save</Button>
                        <Button variant="outline" size="sm" className="h-8" onClick={() => {
                          setEditingMessageId(null);
                          setEditingContent('');
                        }}>Cancel</Button>
                      </div>
                    </div>
                  ) : hasContent && (
                    <p dir={getTextDirection(message.content)} className="break-words whitespace-pre-wrap leading-relaxed text-sm sm:text-base">
                      {message.content}
                    </p>
                  )
                )}

                {/* Attachment */}
                {message.attachment && (
                  <MessageAttachment
                    attachment={message.attachment}
                    isOwn={isOwn}
                    message={message}
                    allMessages={messages}
                    onMessageDelete={deleteMessage}
                    onPreviewChange={setIsImagePreviewOpen}
                  />
                )}
              </div>
            </div>

            {/* Status/Time */}
            {isLastInGroup && isOwn && statusText && (
              <div className={`mt-0.5 ${isRTL ? 'text-left' : 'text-right'} pe-1`}>
                <span className={`text-[10px] text-muted-foreground ${statusText === 'error' ? 'text-destructive' : ''}`}>
                  {isFocused 
                    ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : getStatusText(statusText, t)
                  }
                  {message.edited && ` · ${t('chat.edited')}`}
                  {statusText === 'error' && (
                    <button className="ms-1 hover:text-destructive/80" title={t('chat.retry')}>
                      <RotateCw className="w-3 h-3 inline" />
                    </button>
                  )}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
MessageRow.displayName = 'MessageRow';


// Main virtualized message list component
const VirtualizedMessageList = forwardRef(({
  messages,
  currentUserId,
  isRTL,
  focusedMessageId,
  setFocusedMessageId,
  editingMessageId,
  setEditingMessageId,
  editingContent,
  setEditingContent,
  copiedMessageId,
  draggingMessage,
  dragOffset,
  dragThreshold,
  handleDragStart,
  handleCopyMessage,
  setReplyingTo,
  saveEditMessage,
  confirmDelete,
  deleteMessage,
  setIsImagePreviewOpen,
  getMessageStatus,
  selectedUser,
  selectedGroup,
  socket,
  isConnected,
  setMessages,
  temporaryMessagesRef,
  conversation,
  typingUsers,
  hasMoreMessages,
  loadingOlderMessages,
  onLoadMore,
  onScrollToBottom
}, ref) => {
  const { t, i18n } = useTranslation();
  const listRef = useRef(null);
  const rowHeights = useRef({});
  const [isAtBottom, setIsAtBottom] = useState(true);
  const prevMessagesLength = useRef(messages.length);

  // Process messages into renderable items
  const items = useMemo(() => {
    const result = [];
    
    messages.forEach((message, index) => {
      if (!message || !message.sender) return;

      // Skip batched images (not first in batch)
      const batchId = message.attachment?.batchId;
      const batchIndex = message.attachment?.batchIndex;
      if (batchId && batchIndex !== undefined && batchIndex > 0) {
        result.push({ skip: true, id: `skip-${message._id || index}` });
        return;
      }

      // System message
      if (message.type === 'system') {
        result.push({ type: 'system', message, id: `sys-${message._id || index}` });
        return;
      }

      // Calculate ownership
      const senderId = typeof message.sender === 'string' 
        ? message.sender 
        : (message.sender?._id || message.sender?.id);
      const isOwn = currentUserId && senderId && senderId === currentUserId;

      // Find next visible message for grouping
      let nextVisibleIndex = index + 1;
      while (nextVisibleIndex < messages.length) {
        const nextMsg = messages[nextVisibleIndex];
        const nextBatchId = nextMsg?.attachment?.batchId;
        const nextBatchIndex = nextMsg?.attachment?.batchIndex;
        if (nextBatchId && nextBatchIndex !== undefined && nextBatchIndex > 0) {
          nextVisibleIndex++;
          continue;
        }
        break;
      }
      
      const nextMessage = messages[nextVisibleIndex];
      const nextSenderId = nextMessage?.sender 
        ? (typeof nextMessage.sender === 'string' ? nextMessage.sender : (nextMessage.sender?._id || nextMessage.sender?.id))
        : null;
      const isLastInGroup = !nextMessage || nextMessage.type === 'system' || nextSenderId !== senderId;

      const senderUser = typeof message.sender === 'object' ? message.sender : null;

      result.push({
        type: 'message',
        message,
        isOwn,
        isLastInGroup,
        senderUser,
        id: message._id || message.id || `msg-${index}`
      });
    });

    return result;
  }, [messages, currentUserId]);

  // Get row height
  const getRowHeight = useCallback((index) => {
    return rowHeights.current[index] || ESTIMATED_ROW_HEIGHT;
  }, []);

  // Set row height after measurement
  const setRowHeight = useCallback((index, height) => {
    if (rowHeights.current[index] !== height) {
      rowHeights.current[index] = height;
      listRef.current?.resetAfterIndex(index);
    }
  }, []);

  // Scroll to bottom
  const scrollToBottom = useCallback((behavior = 'auto') => {
    if (listRef.current && items.length > 0) {
      listRef.current.scrollToItem(items.length - 1, 'end');
    }
  }, [items.length]);

  // Expose scrollToBottom to parent
  useImperativeHandle(ref, () => ({
    scrollToBottom,
    scrollToItem: (index) => listRef.current?.scrollToItem(index, 'center')
  }), [scrollToBottom]);

  // Handle scroll
  const handleScroll = useCallback(({ scrollOffset, scrollUpdateWasRequested }) => {
    if (!listRef.current) return;
    
    const outerRef = listRef.current._outerRef;
    if (!outerRef) return;

    const { scrollHeight, clientHeight } = outerRef;
    const atBottom = scrollHeight - scrollOffset - clientHeight < 100;
    setIsAtBottom(atBottom);

    // Load more when near top
    if (scrollOffset < 300 && hasMoreMessages && !loadingOlderMessages && !scrollUpdateWasRequested) {
      onLoadMore?.();
    }
  }, [hasMoreMessages, loadingOlderMessages, onLoadMore]);

  // Auto-scroll on new messages if at bottom
  useEffect(() => {
    if (messages.length > prevMessagesLength.current && isAtBottom) {
      setTimeout(() => scrollToBottom(), 50);
    }
    prevMessagesLength.current = messages.length;
  }, [messages.length, isAtBottom, scrollToBottom]);

  // Initial scroll to bottom
  useEffect(() => {
    const timer = setTimeout(() => scrollToBottom(), 100);
    return () => clearTimeout(timer);
  }, []);

  // Item data for row renderer
  const itemData = useMemo(() => ({
    items,
    currentUserId,
    messages,
    isRTL,
    focusedMessageId,
    setFocusedMessageId,
    editingMessageId,
    setEditingMessageId,
    editingContent,
    setEditingContent,
    copiedMessageId,
    draggingMessage,
    dragOffset,
    dragThreshold,
    handleDragStart,
    handleCopyMessage,
    setReplyingTo,
    saveEditMessage,
    confirmDelete,
    deleteMessage,
    setIsImagePreviewOpen,
    getMessageStatus,
    selectedUser,
    selectedGroup,
    socket,
    isConnected,
    setMessages,
    temporaryMessagesRef,
    conversation,
    t
  }), [
    items, currentUserId, messages, isRTL, focusedMessageId, editingMessageId,
    editingContent, copiedMessageId, draggingMessage, dragOffset, dragThreshold,
    handleDragStart, handleCopyMessage, setReplyingTo, saveEditMessage, confirmDelete,
    deleteMessage, setIsImagePreviewOpen, getMessageStatus, selectedUser, selectedGroup,
    socket, isConnected, setMessages, temporaryMessagesRef, conversation, t,
    setFocusedMessageId, setEditingMessageId, setEditingContent
  ]);

  // Row renderer
  const Row = useCallback(({ index, style, data }) => (
    <MessageRow
      data={data}
      index={index}
      style={style}
      setRowHeight={setRowHeight}
    />
  ), [setRowHeight]);

  return (
    <div className="h-full w-full relative">
      {/* Loading older messages indicator */}
      {loadingOlderMessages && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10">
          <div className="bg-muted/90 backdrop-blur-sm text-muted-foreground text-xs px-3 py-1.5 rounded-full flex items-center gap-2">
            <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            Loading...
          </div>
        </div>
      )}

      <AutoSizer>
        {({ height, width }) => {
          // Debug: log dimensions
          if (process.env.NODE_ENV === 'development' && (height === 0 || width === 0)) {
            console.warn('VirtualizedMessageList: AutoSizer returned zero dimensions', { height, width });
          }
          
          // Don't render list if dimensions are invalid
          if (height === 0 || width === 0) {
            return null;
          }
          
          return (
            <List
              ref={listRef}
              height={height}
              width={width}
              itemCount={items.length}
              itemSize={getRowHeight}
              estimatedItemSize={ESTIMATED_ROW_HEIGHT}
              itemData={itemData}
              onScroll={handleScroll}
              overscanCount={OVERSCAN_COUNT}
              className="scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent"
            >
              {Row}
            </List>
          );
        }}
      </AutoSizer>

      {/* Typing indicator */}
      {typingUsers?.length > 0 && (
        <div className="absolute bottom-2 left-4">
          <div className="max-w-xs sm:max-w-md p-3 rounded-2xl message-other rounded-bl-md">
            <div className="typing-indicator">
              <div className="typing-circle"></div>
              <div className="typing-circle"></div>
              <div className="typing-circle"></div>
            </div>
          </div>
        </div>
      )}

      {/* Scroll to bottom button */}
      {!isAtBottom && (
        <button
          onClick={() => scrollToBottom('smooth')}
          className="absolute bottom-4 right-4 bg-primary text-primary-foreground p-2 rounded-full shadow-lg hover:bg-primary/90 transition-all z-10"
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
