import React, { useState, useRef, useEffect, useCallback, memo } from 'react';
import { Button } from '@/components/ui/button';
import { Send, X, Reply } from 'lucide-react';
import { getTextDirection } from '@/lib/detectRTL';

const MessageInput = memo(({ 
  onSendMessage, 
  onTyping, 
  onStopTyping,
  replyingTo,
  onCancelReply,
  disabled = false,
  placeholder = "Write a message..."
}) => {
  const [message, setMessage] = useState('');
  const [textDirection, setTextDirection] = useState('ltr');
  const textareaRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const lastTypingRef = useRef(0);

  // Auto-focus input on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Focus when replying
  useEffect(() => {
    if (replyingTo) {
      textareaRef.current?.focus();
    }
  }, [replyingTo]);

  // Auto-resize textarea
  const adjustTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    // Reset height to auto to get the correct scrollHeight
    textarea.style.height = 'auto';
    
    // Calculate new height (min 40px, max 120px)
    const minHeight = 40;
    const maxHeight = 120;
    const newHeight = Math.min(Math.max(textarea.scrollHeight, minHeight), maxHeight);
    
    textarea.style.height = `${newHeight}px`;
    textarea.style.overflowY = newHeight >= maxHeight ? 'auto' : 'hidden';
  }, []);

  // Throttled typing indicator
  const handleTyping = useCallback(() => {
    const now = Date.now();
    
    // Throttle to max once per 300ms
    if (now - lastTypingRef.current < 300) return;
    lastTypingRef.current = now;

    onTyping?.();

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Auto-stop typing after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      onStopTyping?.();
    }, 2000);
  }, [onTyping, onStopTyping]);

  const handleSubmit = useCallback((e) => {
    e?.preventDefault();
    
    const trimmedMessage = message.trim();
    if (!trimmedMessage || disabled) return;

    // Clear typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    onStopTyping?.();

    // Send message
    onSendMessage(trimmedMessage);
    
    // Reset state
    setMessage('');
    setTextDirection('ltr');
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = '40px';
      textareaRef.current.focus();
    }
  }, [message, disabled, onSendMessage, onStopTyping]);

  const handleChange = useCallback((e) => {
    const value = e.target.value;
    setMessage(value);
    
    // Update text direction based on content
    if (value.trim()) {
      setTextDirection(getTextDirection(value));
      handleTyping();
    }

    // Adjust height after state update
    requestAnimationFrame(adjustTextareaHeight);
  }, [handleTyping, adjustTextareaHeight]);

  const handleKeyDown = useCallback((e) => {
    // Enter to send, Shift+Enter for new line
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }, [handleSubmit]);

  const handleCancelReply = useCallback(() => {
    onCancelReply?.();
    textareaRef.current?.focus();
  }, [onCancelReply]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const isDisabled = !message.trim() || disabled;

  return (
    <form
      onSubmit={handleSubmit}
      className="sticky bottom-0 inset-x-0 z-30 border-t border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.5rem)' }}
    >
      {/* Reply preview */}
      {replyingTo && (
        <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 border-b border-border">
          <Reply className="h-4 w-4 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-primary truncate">
              Replying to {replyingTo.sender?.username || 'message'}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {replyingTo.content || (replyingTo.attachment ? '📎 Attachment' : '')}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancelReply}
            className="p-1 hover:bg-muted rounded-full transition-colors"
            aria-label="Cancel reply"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2 px-2 sm:px-4 py-2 sm:py-3">
        <textarea
          ref={textareaRef}
          value={message}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          dir={textDirection}
          className={`
            flex-1 min-w-0 resize-none rounded-2xl border border-input bg-background 
            px-4 py-2.5 text-sm ring-offset-background 
            placeholder:text-muted-foreground 
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
            disabled:cursor-not-allowed disabled:opacity-50
            transition-all duration-150
          `}
          style={{ 
            height: '40px',
            maxHeight: '120px',
            minHeight: '40px'
          }}
          autoComplete="off"
          aria-label="Message input"
          maxLength={5000}
          rows={1}
        />
        
        <Button
          type="submit"
          disabled={isDisabled}
          size="icon"
          className={`
            shrink-0 h-10 w-10 rounded-full transition-all duration-200
            ${isDisabled ? 'opacity-50' : 'hover:scale-105 active:scale-95'}
          `}
          aria-label="Send message"
          title={isDisabled ? 'Type a message to send' : 'Send message (Enter)'}
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
});

MessageInput.displayName = 'MessageInput';

export default MessageInput;