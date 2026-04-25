'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/lib/auth-context';
import { getUserChats, subscribeToChats, createChat, getAllUsers, subscribeToUsers } from '@/lib/chat';
import { Chat, User } from '@/types';

function ChatListItem({ chat, currentUserId, onClick }: { chat: Chat; currentUserId: string; onClick: () => void }) {
  const [otherUserId, setOtherUserId] = useState<string | null>(null);
  
  useEffect(() => {
    const other = chat.participants.find(p => p !== currentUserId);
    if (other) setOtherUserId(other);
  }, [chat, currentUserId]);

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-4 hover:bg-accent transition-colors text-left border-b border-border"
    >
      <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
        {chat.isGroup ? (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-center">
          <h3 className="font-semibold truncate">
            {chat.isGroup ? chat.groupName : 'Chat'}
          </h3>
          {chat.lastMessageTime && (
            <span className="text-xs text-foreground/50">
              {formatDistanceToNow(new Date(chat.lastMessageTime), { addSuffix: false })}
            </span>
          )}
        </div>
        <p className="text-sm text-foreground/70 truncate">
          {chat.lastMessage || 'Start a conversation'}
        </p>
      </div>
      {chat.unreadCount > 0 && (
        <div className="w-5 h-5 rounded-full bg-primary text-background text-xs flex items-center justify-center">
          {chat.unreadCount}
        </div>
      )}
    </button>
  );
}

function UserListItem({ user, onClick }: { user: User; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-4 hover:bg-accent transition-colors text-left border-b border-border"
    >
      <div className="relative">
        <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
          {user.displayName?.charAt(0).toUpperCase()}
        </div>
        {user.online && (
          <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background"/>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold truncate">{user.displayName}</h3>
        <p className="text-sm text-foreground/70">{user.online ? 'Online' : 'Offline'}</p>
      </div>
    </button>
  );
}

export default function ChatList() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [chats, setChats] = useState<Chat[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [showUsers, setShowUsers] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!user) return;
    
    const unsubscribeChats = subscribeToChats(user.id, setChats);
    const unsubscribeUsers = subscribeToUsers(setUsers);
    
    return () => {
      unsubscribeChats();
      unsubscribeUsers();
    };
  }, [user]);

  const handleNewChat = async (selectedUser: User) => {
    if (!user) return;
    
    const chatId = await createChat(user.id, selectedUser.id, selectedUser);
    router.push(`/chat/${chatId}`);
  };

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  const filteredChats = chats.filter(chat => 
    chat.groupName?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredUsers = users.filter(u => 
    u.id !== user?.id && 
    u.displayName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between p-4 bg-secondary border-b border-border">
        <h1 className="text-xl font-bold">Chats</h1>
        <button onClick={handleLogout} className="p-2 hover:bg-accent rounded-full transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
          </svg>
        </button>
      </header>

      <div className="p-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search or start new chat"
          className="w-full px-4 py-2 rounded-lg bg-accent border border-border text-foreground placeholder:text-foreground/50 focus:outline-none focus:border-primary"
        />
      </div>

      <div className="flex border-b border-border">
        <button
          onClick={() => setShowUsers(false)}
          className={`flex-1 py-3 text-sm font-medium ${!showUsers ? 'text-primary border-b-2 border-primary' : 'text-foreground/70'}`}
        >
          Chats
        </button>
        <button
          onClick={() => setShowUsers(true)}
          className={`flex-1 py-3 text-sm font-medium ${showUsers ? 'text-primary border-b-2 border-primary' : 'text-foreground/70'}`}
        >
          New Chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {showUsers ? (
          filteredUsers.length > 0 ? (
            filteredUsers.map(u => (
              <UserListItem key={u.id} user={u} onClick={() => handleNewChat(u)} />
            ))
          ) : (
            <div className="p-8 text-center text-foreground/50">
              {search ? 'No users found' : 'No users available'}
            </div>
          )
        ) : (
          filteredChats.length > 0 ? (
            filteredChats.map(chat => (
              <ChatListItem 
                key={chat.id} 
                chat={chat} 
                currentUserId={user?.id || ''}
                onClick={() => router.push(`/chat/${chat.id}`)}
              />
            ))
          ) : (
            <div className="p-8 text-center text-foreground/50">
              No chats yet. Start a new chat!
            </div>
          )
        )}
      </div>
    </div>
  );
}