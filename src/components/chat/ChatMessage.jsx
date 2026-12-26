import React, { memo, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { getTextDirection } from '@/lib/detectRTL';
import MessageAttachment from './MessageAttachment';
import AvatarDecoration from './AvatarDecoration';
import { toAbsoluteUrl } from '@/services/api';
import {
  ChevronDown,
  Trash2,
  Pencil,
  Copy as CopyIcon,
  Check,
  CheckCheck,
  Reply,
  Clock,
  AlertCircle,
  RotateCw
} from 'lucide-react';

// Message Avatar component
const MessageAvatar = memo(({ user, size = 'sm' }) => {
  if (!user) return null;
  
  const hasDecoration = user.avatarDecoration;
  const profilePicUrl = user.profilePicture ? toAbsoluteUrl(user.profilePicture) : null;
  const initial = (user.displayName?.charAt(0) || user.username?.charAt(0) || 'U').toUpperCase();
  
  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-14 h-14',
  };
  
  return (
    <div className={`relative flex-shrink-0 ${sizeClasses[size]}`}>
      {hasDecoration && (
        <AvatarDecoration decorationId={user.avatarDecoration} />
      )}
      <div className={`${sizeClasses[size]} rounded-full overflow-hidden bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center`}>
        {profilePicUrl ? (
          <img
            src={profilePicUrl}
            alt={user.username || 'User'}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className={`${size === 'md' ? 'text-base' : 'text-sm'} font-semibold text-primary`}>{initial}</span>
        )}
      </div>
    </div>
  );
});
MessageAvatar.displayName = 'MessageAvatar';

// Message status icon component
const MessageStatusIcon = memo(({ status, isOwn }) => {
  if (!isOwn) return null;
  
  const baseClass = "h-3 w-3";
  
  switch (status) {
    case 'sending':
      return <Clock className={`${baseClass} animate-pulse opacity-60`} />;
    case 'pending':
      return <Clock className={`${baseClass} text-yellow-500`} />;
    case 'error':
      return <AlertCircle className={`${baseClass} text-red-500`} />;
    case 'sent':
      return <Check className={`${baseClass} opacity-70`} />;
    case 'delivered':
      return <CheckCheck className={`${baseClass} opacity-70`} />;
    case 'seen':
      return <CheckCheck className={`${baseClass} text-blue-400`} />;
    default:
      return <Check className={`${baseClass} opacity-70`} />;
  }
});
MessageStatusIcon.displayName = 'MessageStatusIcon';

// Main ChatMessage component
const ChatMessage = memo(({
  message,
  isOwn,
  currentUser,
  messages,
  onCopy,
  onReply,
  onEdit,
  onDelete,
  onRetry,
  copiedMessageId,
  editingMessageId,
  editingContent,
  onEditingContentChange,
  onSaveEdit,
  onCancelEdit,
  isDragging,
  dragOffset,
  dragThreshold,
  onDragStart
}) => {
  const messageId = message._id || message.id;
  const hasContent = message.content && message.content.trim();
  const isFileOnlyMessage = message.attachment && !hasContent;
  const isSystemMessage = message.type === 'system';
  const isEditing = editingMessageId === messageId;
  const dragProgress = Math.min(dragOffset / dragThreshold, 1);

  // Get message status
  const status = useMemo(() => {
    if (message.status) return message.status;
    if (message.isTemporary) return 'sending';
    
    const delivery = Array.isArray(message.delivery) ? message.delivery : [];
    const hasSeenEntry = delivery.some(d => d.seenAt);
    const hasDeliveredEntry = delivery.some(d => d.deliveredAt);
    
    if (hasSeenEntry) return 'seen';
    if (hasDeliveredEntry) return 'delivered';
    return 'sent';
  }, [message.status, message.isTemporary, message.delivery]);

  // Format time
  const time = useMemo(() => {
    if (!message.createdAt) return '';
    return new Date(message.createdAt).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }, [message.createdAt]);

  // Get reply data
  const replyToData = useMemo(() => {
    let replyTo = message.replyTo;
    if (!replyTo) return null;

    // If it's just an ID, try to find the message
    if (typeof replyTo === 'string' || (replyTo && !replyTo.content && !replyTo.sender)) {
      const replyToId = typeof replyTo === 'string' ? replyTo : (replyTo._id || replyTo.id);
      if (replyToId) {
        const found = messages.find(m => (m._id || m.id)?.toString() === replyToId.toString());
        if (found) return found;
      }
      return null;
    }

    return replyTo;
  }, [message.replyTo, messages]);

  // Handlers
  const handleCopy = useCallback(() => {
    onCopy?.(message.content, messageId);
  }, [message.content, messageId, onCopy]);

  const handleReply = useCallback(() => {
    onReply?.(message);
  }, [message, onReply]);

  const handleEdit = useCallback(() => {
    onEdit?.(message);
  }, [message, onEdit]);

  const handleDelete = useCallback(() => {
    onDelete?.(messageId);
  }, [messageId, onDelete]);

  const handleRetry = useCallback(() => {
    onRetry?.(message);
  }, [message, onRetry]);

  const handleDragStart = useCallback((e) => {
    onDragStart?.(e, message, isOwn);
  }, [message, isOwn, onDragStart]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (editingContent?.trim()) {
        onSaveEdit?.(messageId, editingContent.trim());
      }
    } else if (e.key === 'Escape') {
      onCancelEdit?.();
    }
  }, [editingContent, messageId, onSaveEdit, onCancelEdit]);

  // System message
  if (isSystemMessage) {
    return (
      <div className="flex justify-center my-2">
        <div className="px-3 py-1.5 rounded-full bg-muted/50 text-muted-foreground text-xs sm:text-sm text-center max-w-[80%]">
          {message.content}
        </div>
      </div>
    );
  }

  const textDirection = hasContent ? getTextDirection(message.content) : 'ltr';
  
  // Get sender info for avatar
  const sender = message.sender;
  const senderUser = typeof sender === 'object' ? sender : null;

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group items-start gap-2`}>
      {/* Avatar for other user's messages - positioned at top left */}
      {!isOwn && senderUser && (
        <div className="flex-shrink-0">
          <MessageAvatar user={senderUser} size="sm" />
        </div>
      )}
      
      <div
        className={`
          relative rounded-2xl shadow-sm max-w-[80%] sm:max-w-md
          ${isOwn ? 'message-own rounded-br-md' : 'message-other rounded-bl-md'}
          ${isFileOnlyMessage ? 'p-2' : 'p-3 sm:p-4'}
          ${isDragging ? 'transition-transform duration-75 ease-out select-none' : 'transition-all duration-200'}
          ${status === 'error' ? 'ring-1 ring-red-500/50 opacity-80' : ''}
          ${status === 'sending' || status === 'pending' ? 'opacity-80' : ''}
        `}
        style={isDragging ? {
          transform: `translateX(${isOwn ? -dragOffset : dragOffset}px)`,
          opacity: 1 - (dragProgress * 0.15)
        } : undefined}
        onPointerDown={handleDragStart}
        onTouchStart={handleDragStart}
      >
        {/* Drag indicator */}
        {isDragging && dragOffset > 10 && (
          <div
            className={`absolute top-1/2 -translate-y-1/2 ${isOwn ? 'right-full mr-3' : 'left-full ml-3'} flex items-center justify-center`}
            style={{
              opacity: dragProgress,
              transform: `scale(${0.5 + dragProgress * 0.5})`
            }}
          >
            <div className={`rounded-full p-2 ${isOwn ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'} shadow-lg`}>
              <Reply className="h-4 w-4" />
            </div>
          </div>
        )}

        {/* Options dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="absolute -top-1 -right-1 h-6 w-6 bg-background border border-border rounded-full shadow-sm hover:bg-accent z-10 text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Message options"
            >
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-40 z-[200]">
            {!message.attachment && hasContent && (
              <DropdownMenuItem onClick={handleCopy} className="cursor-pointer">
                {copiedMessageId === messageId ? (
                  <Check className="h-4 w-4 mr-2 text-green-600" />
                ) : (
                  <CopyIcon className="h-4 w-4 mr-2" />
                )}
                {copiedMessageId === messageId ? 'Copied' : 'Copy'}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={handleReply} className="cursor-pointer">
              <Reply className="h-4 w-4 mr-2" />
              Reply
            </DropdownMenuItem>
            {isOwn && !message.attachment && hasContent && !message.isDeleted && (
              <DropdownMenuItem onClick={handleEdit} className="cursor-pointer">
                <Pencil className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
            )}
            {isOwn && (
              <DropdownMenuItem onClick={handleDelete} className="text-destructive focus:text-destructive cursor-pointer">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Reply preview */}
        {replyToData && (replyToData.content || replyToData.attachment) && (
          <div className={`mb-2 pb-2 pt-1.5 px-2 rounded-lg border-l-2 ${
            isOwn ? 'border-primary-foreground/30 bg-muted/50' : 'border-muted-foreground/30 bg-muted/50'
          } text-xs`}>
            <div className="flex items-center gap-1 mb-1">
              <Reply className={`h-3 w-3 ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`} />
              <span className={`font-medium ${isOwn ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                {(() => {
                  const replySender = typeof replyToData.sender === 'object' ? replyToData.sender : null;
                  const replySenderId = replySender?._id || replySender?.id;
                  const currentUserId = currentUser?.id || currentUser?._id;
                  if (replySenderId && currentUserId && replySenderId.toString() === currentUserId.toString()) {
                    return 'You';
                  }
                  return replySender?.displayName || replySender?.username || 'Unknown';
                })()}
              </span>
            </div>
            <p
              dir={replyToData.content ? getTextDirection(replyToData.content) : 'ltr'}
              className={`truncate ${isOwn ? 'text-primary-foreground/60' : 'text-muted-foreground/70'}`}
            >
              {replyToData.attachment ? `📎 ${replyToData.attachment.fileType || 'File'}` : replyToData.content}
            </p>
          </div>
        )}

        {/* Message content */}
        {!isFileOnlyMessage && (
          isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editingContent}
                dir={getTextDirection(editingContent || '')}
                onChange={(e) => onEditingContentChange?.(e.target.value)}
                onKeyDown={handleKeyDown}
                autoFocus
                className="text-sm sm:text-base w-full resize-none whitespace-pre-wrap bg-transparent outline-none min-h-[60px]"
                rows={3}
              />
              <div className="flex gap-2">
                <Button size="sm" className="h-8" onClick={() => onSaveEdit?.(messageId, editingContent?.trim())}>
                  Save
                </Button>
                <Button variant="outline" size="sm" className="h-8" onClick={onCancelEdit}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : hasContent && (
            <p
              dir={textDirection}
              className="break-words whitespace-pre-wrap leading-relaxed text-sm sm:text-base message-content"
            >
              {message.content}
            </p>
          )
        )}

        {/* Attachment */}
        {message.attachment && (
          <div className={hasContent ? 'mt-2' : ''}>
            <MessageAttachment attachment={message.attachment} isOwn={isOwn} />
          </div>
        )}

        {/* Footer */}
        <div className={`flex items-center gap-1.5 mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
          {message.edited && (
            <span className={`text-[10px] ${isOwn ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
              edited
            </span>
          )}
          <span className={`text-[11px] ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
            {time}
          </span>
          <MessageStatusIcon status={status} isOwn={isOwn} />
          {status === 'error' && (
            <button onClick={handleRetry} className="p-0.5 text-red-500 hover:text-red-400" title="Retry">
              <RotateCw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
      
      {/* Avatar for own messages - positioned at top right */}
      {isOwn && currentUser && (
        <div className="flex-shrink-0">
          <MessageAvatar user={currentUser} size="sm" />
        </div>
      )}
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison for better memoization
  const prevMsg = prevProps.message;
  const nextMsg = nextProps.message;
  
  return (
    prevMsg._id === nextMsg._id &&
    prevMsg.content === nextMsg.content &&
    prevMsg.edited === nextMsg.edited &&
    prevMsg.status === nextMsg.status &&
    prevMsg.isTemporary === nextMsg.isTemporary &&
    prevProps.isOwn === nextProps.isOwn &&
    prevProps.copiedMessageId === nextProps.copiedMessageId &&
    prevProps.editingMessageId === nextProps.editingMessageId &&
    prevProps.editingContent === nextProps.editingContent &&
    prevProps.isDragging === nextProps.isDragging &&
    prevProps.dragOffset === nextProps.dragOffset &&
    JSON.stringify(prevMsg.delivery) === JSON.stringify(nextMsg.delivery)
  );
});

ChatMessage.displayName = 'ChatMessage';

export default ChatMessage;
