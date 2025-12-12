import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import ConversationsList from './ConversationsList';

const ChatSidebar = ({ onSelectConversation, currentUser, activeConversation, conversations }) => {
  return (
    <div className="w-80 md:w-96 lg:w-[24rem] xl:w-[26rem] 2xl:w-[28rem] border-r border-gray-200 bg-white flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-semibold">Chats</h2>
      </div>

      {/* Search */}
      <div className="p-6 border-b border-gray-200">
        <Input placeholder="Search conversations..." className="h-12 text-base" />
      </div>

      {/* Conversations List */}
      <ScrollArea className="flex-1">
        <ConversationsList
          onSelectConversation={onSelectConversation}
          currentUser={currentUser}
          activeConversation={activeConversation}
          conversations={conversations}
        />
      </ScrollArea>
    </div>
  );
};

export default ChatSidebar;