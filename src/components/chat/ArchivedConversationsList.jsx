import React, { memo } from 'react';
import ConversationsList from '@/components/chat/ConversationsList';

const ArchivedConversationsList = memo(({ onSelectConversation, currentUser, activeConversation, conversations, typingUsers = [], loading = false }) => {
  return (
    <ConversationsList
      onSelectConversation={onSelectConversation}
      currentUser={currentUser}
      activeConversation={activeConversation}
      conversations={conversations}
      typingUsers={typingUsers}
      loading={loading}
      showArchived={true}
    />
  );
});

ArchivedConversationsList.displayName = 'ArchivedConversationsList';

export default ArchivedConversationsList;
