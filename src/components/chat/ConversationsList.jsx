import React, { useState, useEffect, memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import CreateGroupModal from './CreateGroupModal';
import { useSocket } from '@/context/SocketContext';
import { toAbsoluteUrl } from '@/services/api';
import AvatarDecoration from './AvatarDecoration';
import { Archive, ChevronRight } from 'lucide-react';

// Avatar component with decoration support
const ConversationAvatar = ({ conversation, isGroup, isActive, noteText, getProfilePicUrl }) => {
  const hasDecoration = !isGroup && conversation.otherUser?.avatarDecoration;
  
  return (
    <div className="relative flex-shrink-0 overflow-visible">
      {/* Avatar Decoration (only for direct messages) */}
      {hasDecoration && (
        <AvatarDecoration decorationId={conversation.otherUser.avatarDecoration} size="lg" />
      )}
      <div 
        className={`
          relative rounded-full overflow-hidden transition-all duration-200
          ${isActive ? 'ring-2 ring-primary ring-offset-2' : noteText ? 'ring-2 ring-primary/80 ring-offset-2 group-hover:scale-105' : 'group-hover:scale-105'}
        `}
        style={hasDecoration ? { transform: 'scale(1.12)' } : undefined}
      >
        <div className="w-14 h-14 bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
          {(() => {
            if (isGroup) {
              if (conversation.groupPhoto) {
                return (
                  <img
                    src={toAbsoluteUrl(conversation.groupPhoto)}
                    alt={conversation.groupName || 'Group'}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                );
              }
              const initial = (conversation.groupName?.charAt(0) || 'G').toUpperCase();
              return <span className="text-lg font-semibold text-primary">{initial}</span>;
            }
            if (getProfilePicUrl(conversation.otherUser)) {
              return (
                <img
                  src={getProfilePicUrl(conversation.otherUser)}
                  alt={conversation.otherUser?.username || 'User'}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              );
            }
            const initial = (conversation.otherUser?.username?.charAt(0) || 'U').toUpperCase();
            return <span className="text-lg font-semibold text-primary">{initial}</span>;
          })()}
        </div>
      </div>
      {/* Online Status Indicator (only for direct) */}
      {!isGroup && (
        <div
          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-background transition-all z-10 ${conversation.otherUser?.isOnline ? 'bg-green-500' : 'bg-muted-foreground/50'
            } ${isActive ? 'scale-110' : ''}`}
        ></div>
      )}
    </div>
  );
};

const ConversationsList = memo(({ onSelectConversation, currentUser, activeConversation, conversations, onOpenArchived, showArchived, onBackToChats, hasArchived, typingUsers = [], loading = false }) => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [openCreate, setOpenCreate] = useState(false);
  const [archiveTab, setArchiveTab] = useState('all');
  const [chatsTab, setChatsTab] = useState('all');
  const { group } = useSocket();

  useEffect(() => {
    if (group) {
      onSelectConversation(group);
    }
  }, [group, onSelectConversation]);

  // Preload avatar decorations for conversations
  useEffect(() => {
    if (!conversations || conversations.length === 0) return;
    
    const decorationIds = conversations
      .filter(c => !c.isGroup && c.otherUser?.avatarDecoration)
      .map(c => c.otherUser.avatarDecoration);
  }, [conversations]);

  useEffect(() => {
    if (!showArchived) {
      setArchiveTab('all');
    } else {
      setChatsTab('all');
    }
  }, [showArchived]);

  const safeConversations = conversations || [];

  const filteredConversations = useMemo(() => {
    let filtered = safeConversations.filter(conv => {
      if (!conv) return false;

      const isGroup = conv.isGroup === true || (!!conv.groupName);

      // Filter by tab selection (works for both archived and regular chats)
      const activeTab = showArchived ? archiveTab : chatsTab;
      if (activeTab === 'direct' && isGroup) return false;
      if (activeTab === 'group' && !isGroup) return false;
      // 'all' tab shows both types

      // Support both direct and group
      const title = isGroup ? (conv.groupName || '') : (conv.otherUser?.displayName || conv.otherUser?.username || '');
      const username = isGroup ? '' : (conv.otherUser?.username || '');
      const email = isGroup ? '' : (conv.otherUser?.email || '');
      const q = searchTerm.toLowerCase();
      return title.toLowerCase().includes(q) || username.toLowerCase().includes(q) || email.toLowerCase().includes(q);
    });

    return filtered;
  }, [safeConversations, searchTerm, showArchived, archiveTab, chatsTab]);

  const formatLastMessage = (message, conversation) => {
    if (!message) {
      return t('chat.noMessagesYet');
    }

    // Safe sender name function - FIXED for string ID case
    const getSenderName = () => {
      const isGroup = conversation?.isGroup === true || !!conversation?.groupName;
      // If message.sender is a string ID (not an object)
      if (typeof message.sender === 'string') {
        const currentUserId = currentUser?.id || currentUser?._id;
        if (currentUserId && message.sender === currentUserId) {
          return t('chat.you');
        } else {
          return isGroup
            ? t('chat.someone')
            : conversation.otherUser?.displayName ||
                conversation.otherUser?.username ||
                t('chat.someone');
        }
      }

      // If message.sender is an object (fallback)
      if (message.sender && typeof message.sender === 'object') {
        const currentUserId = currentUser?.id || currentUser?._id;
        const senderId = message.sender._id || message.sender.id;
        if (currentUserId && senderId && currentUserId === senderId) {
          return t('chat.you');
        }
        return (
          message.sender.displayName ||
          message.sender.username ||
          (isGroup
            ? t('chat.someone')
            : conversation.otherUser?.displayName ||
              conversation.otherUser?.username ||
              t('chat.someone'))
        );
      }

      // Final fallback
      return t('chat.someone');
    };

    // For file messages
    if (message.attachment && (!message.content || !message.content.trim())) {
      const fileType = message.attachment.fileType;
      const senderName = getSenderName();

      switch (fileType) {
        case 'image':
          return `${senderName} ${t('chat.sentPhoto')}`;
        case 'audio':
          return `${senderName} ${t('chat.sentVoice')}`;
        case 'video':
          return `${senderName} ${t('chat.sentVideo')}`;
        default:
          return `${senderName} ${t('chat.sentFile')}`;
      }
    }

    // For text messages
    if (message.content && message.content.trim()) {
      const content = message.content.length > 35
        ? message.content.substring(0, 35) + '...'
        : message.content;

      const senderName = getSenderName();
      const youText = t('chat.you');
      const senderPrefix = senderName === youText ? `${youText}: ` : `${senderName}: `;

      return `${senderPrefix}${content}`;
    }

    return t('chat.noMessagesYet');
  };

  const formatTime = (date) => {
    if (!date) return '';

    try {
      const now = new Date();
      const messageDate = new Date(date);
      const diffInHours = (now - messageDate) / (1000 * 60 * 60);

      if (diffInHours < 1) {
        const diffInMinutes = Math.floor(diffInHours * 60);
        if (diffInMinutes < 1) return 'now';
        return `${diffInMinutes}m`;
      } else if (diffInHours < 24) {
        return `${Math.floor(diffInHours)}h`;
      } else if (diffInHours < 168) { // 7 days
        return `${Math.floor(diffInHours / 24)}d`;
      } else {
        return messageDate.toLocaleDateString([], { month: 'short', day: 'numeric' });
      }
    } catch (error) {
      return '';
    }
  };

  const getProfilePicUrl = (user) => toAbsoluteUrl(user?.profilePic || '');
  const getActiveNoteText = (note) => {
    if (!note || !note.text) return '';
    if (!note.expiresAt) return note.text;
    try {
      const expires = new Date(note.expiresAt);
      if (expires <= new Date()) return '';
      return note.text;
    } catch {
      return note.text;
    }
  };

  const hasUnreadMessages = (conversation) => {
    // You can implement unread message logic here
    // For now, return false as placeholder
    return false;
  };

  const getLastMessagePreview = (conversation) => {
    // If there's a last message, format it normally
    if (conversation.lastMessage) {
      return formatLastMessage(conversation.lastMessage, conversation);
    }

    // If no last message but conversation exists, show appropriate text
    // Check if this conversation has any activity (messages were sent/deleted)
    const hasBeenActive = conversation.updatedAt &&
      conversation.createdAt &&
      conversation.updatedAt !== conversation.createdAt;

    if (hasBeenActive) {
      // Show a friendly prompt using name based on type
      const isGroup = conversation?.isGroup === true || !!conversation?.groupName;
      const name = isGroup
        ? conversation.groupName || t('chat.group')
        : conversation.otherUser?.displayName ||
          conversation.otherUser?.username ||
          t('chat.unknownUser');
      return `${t('chat.message')} ${name}`;
    }

    // Brand new conversation with no messages ever
    return t('chat.startConversation');
  };

  return (
    <div className="w-full bg-card flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="p-4 border-b border-border/50">
        {/* Search at top */}
        <div className="relative mb-3">
          <Input
            placeholder={t('chat.searchConversations')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-background/50 border-border/50 rounded-full ps-10 h-10 focus:bg-background transition-colors"
          />
          <div className="absolute start-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
            <SearchIcon className="h-4 w-4" />
          </div>
        </div>

        {/* Create Group button below search */}
        <Button size="sm" onClick={() => setOpenCreate(true)} className="w-full justify-center">
          {t('chat.createGroup')}
        </Button>
      </div>

      <AnimatePresence mode="wait" custom={showArchived}>
        <motion.div
          key={showArchived ? 'archived' : 'chats'}
          custom={showArchived}
          variants={{
            enter: (isArchived) => ({
              x: isArchived ? 20 : -20,
              opacity: 0,
            }),
            center: {
              x: 0,
              opacity: 1,
            },
            exit: (isArchived) => ({
              x: isArchived ? -20 : 20,
              opacity: 0,
            }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="flex-1 flex flex-col min-h-0"
        >
          {showArchived ? (
            <>
              {/* Back to Chats button when viewing archived */}
              <button
                onClick={onBackToChats}
                className="w-full flex items-center px-4 py-3 border-b border-border/50 hover:bg-accent/30 transition-colors"
              >
                <ChevronRight className="h-5 w-5 text-muted-foreground rotate-180 rtl:rotate-0 order-first rtl:order-last" />
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-2">
                  <Archive className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 text-start rtl:text-end">
                  <span className="font-medium text-foreground">{t('chat.archivedChats')}</span>
                  <p className="text-xs text-muted-foreground">{t('chat.tapToGoBack')}</p>
                </div>
              </button>

              {/* Conversations List (Archived) */}
              <ScrollArea className="flex-1 min-h-0">
                <div className="p-2">
                  {loading ? (
                    <div className="text-center text-muted-foreground py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                      {t('common.loading')}
                    </div>
                  ) : filteredConversations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                        <Archive className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <h3 className="font-semibold text-foreground mb-2">
                        {searchTerm ? t('chat.noConversationsFound') : t('chat.noArchivedChats')}
                      </h3>
                      <p className="text-sm text-muted-foreground max-w-xs">
                        {searchTerm ? t('chat.tryDifferentName') : t('chat.archivedWillAppear')}
                      </p>
                    </div>
                  ) : (
                    filteredConversations.map((conversation) => {
                      const lastMessagePreview = getLastMessagePreview(conversation);
                      const isActive = activeConversation?._id === conversation._id;
                      const hasUnread = hasUnreadMessages(conversation);
                      const isGroup = conversation?.isGroup === true || !!conversation?.groupName;
                      const noteText = !isGroup ? getActiveNoteText(conversation.otherUser?.note) : '';

                      return (
                        <div
                          key={conversation._id}
                          className={`relative group cursor-pointer transition-all duration-200 ${isActive
                            ? 'bg-accent/50'
                            : 'hover:bg-accent/30'
                            }`}
                        >
                          <Button
                            variant="ghost"
                            className="w-full justify-start p-3 h-auto rounded-none hover:bg-transparent"
                            onClick={() => onSelectConversation(conversation)}
                          >
                            <div className="flex items-center gap-3 w-full rtl:flex-row-reverse">
                              <ConversationAvatar 
                                conversation={conversation}
                                isGroup={isGroup}
                                isActive={isActive}
                                noteText={noteText}
                                getProfilePicUrl={getProfilePicUrl}
                              />

                              {/* Content */}
                              <div className="flex-1 min-w-0 text-left rtl:text-right">
                                <div className="flex items-center justify-between mb-1 rtl:flex-row-reverse">
                                  <div className="flex items-center gap-2 rtl:flex-row-reverse">
                                    <p className="font-semibold text-foreground text-sm truncate">
                                      {isGroup ? (conversation.groupName || t('chat.group')) : (conversation.otherUser?.displayName || conversation.otherUser?.username || t('chat.unknownUser'))}
                                    </p>
                                    {hasUnread && (
                                      <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0"></div>
                                    )}
                                  </div>

                                  {/* Time */}
                                  {conversation.lastMessage && (
                                    <span className={`text-xs whitespace-nowrap flex-shrink-0 ${hasUnread ? 'text-primary font-medium' : 'text-muted-foreground'
                                      }`}>
                                      {formatTime(conversation.lastMessage.createdAt)}
                                    </span>
                                  )}
                                </div>

                                {noteText && (
                                  <p className="text-xs text-primary/90 truncate mb-0.5">
                                    {noteText}
                                  </p>
                                )}
                                <p className={`text-sm truncate leading-tight ${hasUnread ? 'text-foreground font-medium' : 'text-muted-foreground'
                                  }`}>
                                  {(() => {
                                    const typingInConv = typingUsers.find(u => u.conversationId === conversation._id);
                                    if (typingInConv) {
                                      return (
                                        <div className="flex items-center gap-2 rtl:flex-row-reverse">
                                          <span className="italic text-primary">{t('chat.typing')}</span>
                                          <div className="flex gap-1">
                                            <div className="w-1 h-1 bg-primary rounded-full typing-animate-dot"></div>
                                            <div className="w-1 h-1 bg-primary rounded-full typing-animate-dot" style={{ animationDelay: '0.2s' }}></div>
                                            <div className="w-1 h-1 bg-primary rounded-full typing-animate-dot" style={{ animationDelay: '0.4s' }}></div>
                                          </div>
                                        </div>
                                      );
                                    }
                                    return lastMessagePreview;
                                  })()}
                                </p>
                              </div>
                            </div>
                          </Button>

                          {/* Bottom border */}
                          <div className="absolute bottom-0 start-14 end-0 h-px bg-border/50"></div>
                        </div>
                      );
                    })
                  )}
                </div>
              </ScrollArea>
            </>
          ) : (
            <>
              {/* Archived Link */}
              {hasArchived && (
                <button
                  onClick={onOpenArchived}
                  className="w-full flex items-center px-4 py-3 border-b border-border/50 hover:bg-accent/30 transition-colors"
                >
                  <ChevronRight className="h-5 w-5 text-muted-foreground rtl:rotate-180 order-last rtl:order-first" />
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-2">
                    <Archive className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <span className="font-medium text-foreground flex-1 text-start rtl:text-end">{t('chat.archived')}</span>
                </button>
              )}

              {/* Conversations List (Active) */}
              <ScrollArea className="flex-1 min-h-0">
                <div className="p-2">
                  {loading ? (
                    <div className="text-center text-muted-foreground py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                      {t('common.loading')}
                    </div>
                  ) : filteredConversations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                        <MessageCircleIcon className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <h3 className="font-semibold text-foreground mb-2">
                        {searchTerm ? t('chat.noConversationsFound') : t('chat.noMessagesYet')}
                      </h3>
                      <p className="text-sm text-muted-foreground max-w-xs">
                        {searchTerm ? t('chat.tryDifferentName') : t('chat.startByMessaging')}
                      </p>
                    </div>
                  ) : (
                    filteredConversations.map((conversation) => {
                      const lastMessagePreview = getLastMessagePreview(conversation);
                      const isActive = activeConversation?._id === conversation._id;
                      const hasUnread = hasUnreadMessages(conversation);
                      const isGroup = conversation?.isGroup === true || !!conversation?.groupName;
                      const noteText = !isGroup ? getActiveNoteText(conversation.otherUser?.note) : '';

                      return (
                        <div
                          key={conversation._id}
                          className={`relative group cursor-pointer transition-all duration-200 ${isActive
                            ? 'bg-accent/50'
                            : 'hover:bg-accent/30'
                            }`}
                        >
                          <Button
                            variant="ghost"
                            className="w-full justify-start p-3 h-auto rounded-none hover:bg-transparent"
                            onClick={() => onSelectConversation(conversation)}
                          >
                            <div className="flex items-center gap-3 w-full rtl:flex-row-reverse">
                              <ConversationAvatar 
                                conversation={conversation}
                                isGroup={isGroup}
                                isActive={isActive}
                                noteText={noteText}
                                getProfilePicUrl={getProfilePicUrl}
                              />

                              {/* Content */}
                              <div className="flex-1 min-w-0 text-left rtl:text-right">
                                <div className="flex items-center justify-between mb-1 rtl:flex-row-reverse">
                                  <div className="flex items-center gap-2 rtl:flex-row-reverse">
                                    <p className="font-semibold text-foreground text-sm truncate">
                                      {isGroup ? (conversation.groupName || t('chat.group')) : (conversation.otherUser?.displayName || conversation.otherUser?.username || t('chat.unknownUser'))}
                                    </p>
                                    {hasUnread && (
                                      <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0"></div>
                                    )}
                                  </div>

                                  {/* Time */}
                                  {conversation.lastMessage && (
                                    <span className={`text-xs whitespace-nowrap flex-shrink-0 ${hasUnread ? 'text-primary font-medium' : 'text-muted-foreground'
                                      }`}>
                                      {formatTime(conversation.lastMessage.createdAt)}
                                    </span>
                                  )}
                                </div>

                                {noteText && (
                                  <p className="text-xs text-primary/90 truncate mb-0.5">
                                    {noteText}
                                  </p>
                                )}
                                <p className={`text-sm truncate leading-tight ${hasUnread ? 'text-foreground font-medium' : 'text-muted-foreground'
                                  }`}>
                                  {(() => {
                                    const typingInConv = typingUsers.find(u => u.conversationId === conversation._id);
                                    if (typingInConv) {
                                      return (
                                        <div className="flex items-center gap-2 rtl:flex-row-reverse">
                                          <span className="italic text-primary">{t('chat.typing')}</span>
                                          <div className="flex gap-1">
                                            <div className="w-1 h-1 bg-primary rounded-full typing-animate-dot"></div>
                                            <div className="w-1 h-1 bg-primary rounded-full typing-animate-dot" style={{ animationDelay: '0.2s' }}></div>
                                            <div className="w-1 h-1 bg-primary rounded-full typing-animate-dot" style={{ animationDelay: '0.4s' }}></div>
                                          </div>
                                        </div>
                                      );
                                    }
                                    return lastMessagePreview;
                                  })()}
                                </p>
                              </div>
                            </div>
                          </Button>

                          {/* Bottom border */}
                          <div className="absolute bottom-0 start-14 end-0 h-px bg-border/50"></div>
                        </div>
                      );
                    })
                  )}
                </div>
              </ScrollArea>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <CreateGroupModal
        open={openCreate}
        onOpenChange={setOpenCreate}
      />
    </div>
  );
});

ConversationsList.displayName = 'ConversationsList';

// Icon Components
const SearchIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const MessageCircleIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);

export default ConversationsList;

