export interface User {
  id: string;
  email: string;
  displayName: string;
  photoURL?: string;
  online: boolean;
  lastSeen?: Date;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  imageURL?: string;
  timestamp: Date;
  read: boolean;
  type: 'text' | 'image' | 'call';
}

export interface Chat {
  id: string;
  participants: string[];
  lastMessage?: Message;
  lastMessageTime?: Date;
  unreadCount: number;
  isGroup: boolean;
  groupName?: string;
  groupPhoto?: string;
  createdAt: Date;
}

export interface Call {
  id: string;
  callerId: string;
  receiverId: string;
  type: 'audio' | 'video';
  status: 'missed' | 'accepted' | 'declined';
  timestamp: Date;
  duration?: number;
}