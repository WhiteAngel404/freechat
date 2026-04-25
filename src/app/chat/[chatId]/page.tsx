'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format, isToday, isYesterday } from 'date-fns';
import { useAuth } from '@/lib/auth-context';
import { subscribeToMessages, sendMessage, getAllUsers } from '@/lib/chat';
import { Message, User } from '@/types';

function MessageBubble({ message, isOwn }: { message: Message; isOwn: boolean }) {
  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2`}>
      <div className={`max-w-[75%] ${isOwn ? 'bg-outgoing' : 'bg-incoming'} rounded-2xl ${isOwn ? 'rounded-br-md' : 'rounded-bl-md'} px-4 py-2`}>
        {message.imageURL && (
          <img src={message.imageURL} alt="Image" className="rounded-lg max-w-full mb-2" />
        )}
        {message.text && <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>}
        <div className="flex items-center justify-end gap-1 mt-1">
          <span className="text-[10px] text-foreground/50">
            {format(new Date(message.timestamp), 'HH:mm')}
          </span>
          {isOwn && message.read && (
            <svg className="w-3 h-3 text-primary" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z"/>
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}

function DateSeparator({ date }: { date: Date }) {
  const label = isToday(date) ? 'Today' : isYesterday(date) ? 'Yesterday' : format(date, 'MMMM d, yyyy');
  return (
    <div className="flex items-center justify-center my-4">
      <div className="bg-secondary px-4 py-1 rounded-full text-xs text-foreground/70">
        {label}
      </div>
    </div>
  );
}

export default function ChatView() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const chatId = params.chatId as string;
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [otherUser, setOtherUser] = useState<User | null>(null);
  const [chatInfo, setChatInfo] = useState<{isGroup: boolean; groupName?: string; participants: string[]}>({isGroup: false, participants: []});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!chatId) return;
    
    const unsubscribe = subscribeToMessages(chatId, (msgs) => {
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [chatId]);

  useEffect(() => {
    async function loadChatInfo() {
      const { doc, getDoc } = await import('firebase/firestore');
      const { db } = await import('@/lib/firebase');
      
      const chatDoc = await getDoc(doc(db, 'chats', chatId));
      if (chatDoc.exists()) {
        const data = chatDoc.data();
        setChatInfo({
          isGroup: data.isGroup || false,
          groupName: data.groupName,
          participants: data.participants || [],
        });
        
        if (!data.isGroup && user) {
          const otherId = (data.participants || []).find((p: string) => p !== user.id);
          if (otherId) {
            const users = await getAllUsers();
            const found = users.find(u => u.id === otherId);
            if (found) setOtherUser(found);
          }
        }
      }
    }
    
    loadChatInfo();
  }, [chatId, user]);

  const handleSend = async () => {
    if (!inputText.trim() || !user || sending) return;
    
    setSending(true);
    setInputText('');
    
    try {
      await sendMessage(chatId, user.id, inputText.trim());
    } catch (err) {
      console.error('Failed to send message:', err);
      setInputText(inputText);
    }
    
    setSending(false);
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    setSending(true);
    try {
      await sendMessage(chatId, user.id, '', file);
    } catch (err) {
      console.error('Failed to send image:', err);
    }
    setSending(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-3 p-4 bg-secondary border-b border-border">
        <button onClick={() => router.push('/chat')} className="p-2 hover:bg-accent rounded-full">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
          </svg>
        </button>
        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
          {chatInfo.isGroup ? (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
            </svg>
          ) : (
            otherUser?.displayName?.charAt(0).toUpperCase() || '?'
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold truncate">
            {chatInfo.isGroup ? chatInfo.groupName : otherUser?.displayName || 'Chat'}
          </h2>
          {otherUser && (
            <p className="text-xs text-foreground/70">
              {otherUser.online ? 'Online' : 'last seen recently'}
            </p>
          )}
        </div>
        <button className="p-2 hover:bg-accent rounded-full">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
          </svg>
        </button>
        <button className="p-2 hover:bg-accent rounded-full">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>
          </svg>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-4 bg-background scrollbar-hide">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-foreground/50">
            <svg className="w-16 h-16 mb-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
            </svg>
            <p>Send a message to start the conversation</p>
          </div>
        ) : (
          <>
            {messages.map((msg, index) => {
              const prevMsg = messages[index - 1];
              const showDate = !prevMsg || 
                new Date(msg.timestamp).toDateString() !== new Date(prevMsg.timestamp).toDateString();
              
              return (
                <div key={msg.id}>
                  {showDate && <DateSeparator date={new Date(msg.timestamp)} />}
                  <MessageBubble message={msg} isOwn={msg.senderId === user?.id} />
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <div className="p-4 bg-secondary border-t border-border">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageSelect}
          accept="image/*"
          className="hidden"
        />
        <div className="flex items-end gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 hover:bg-accent rounded-full transition-colors"
          >
            <svg className="w-6 h-6 text-foreground/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
          </button>
          <div className="flex-1 bg-accent rounded-2xl px-4 py-2 flex items-end gap-2">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Type a message"
              rows={1}
              className="flex-1 bg-transparent resize-none focus:outline-none max-h-32"
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!inputText.trim() || sending}
            className="p-3 bg-primary text-background rounded-full hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {inputText.trim() ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/>
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}