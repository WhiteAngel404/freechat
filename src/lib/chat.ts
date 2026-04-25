'use client';

import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { Message, Chat, User } from '@/types';
import { v4 as uuidv4 } from 'uuid';

const IMGBB_API_KEY = '4b17233db072761756aba1bd626ee4a1';

export async function uploadToImgBB(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);
  formData.append('key', IMGBB_API_KEY);

  const response = await fetch('https://api.imgbb.com/1/upload', {
    method: 'POST',
    body: formData,
  });

  const data = await response.json();
  if (data.success) {
    return data.data.url;
  }
  throw new Error('Failed to upload image');
}

export async function createChat(currentUserId: string, otherUserId: string, otherUser: User): Promise<string> {
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', currentUserId)
  );
  
  const snapshot = await getDocs(q);
  for (const chatDoc of snapshot.docs) {
    const data = chatDoc.data();
    if (data.participants.includes(otherUserId) && !data.isGroup) {
      return chatDoc.id;
    }
  }
  
  const chatId = uuidv4();
  await setDoc(doc(db, 'chats', chatId), {
    id: chatId,
    participants: [currentUserId, otherUserId],
    participantNames: {
      [currentUserId]: 'You',
      [otherUserId]: otherUser.displayName
    },
    unreadCount: 0,
    isGroup: false,
    createdAt: serverTimestamp(),
  });
  
  return chatId;
}

export async function sendMessage(chatId: string, senderId: string, text: string, imageFile?: File): Promise<Message> {
  const messageId = uuidv4();
  let imageURL: string | undefined;
  
  if (imageFile) {
    imageURL = await uploadToImgBB(imageFile);
  }
  
  const message: Omit<Message, 'id'> = {
    chatId,
    senderId,
    text,
    imageURL,
    timestamp: new Date(),
    read: false,
    type: imageFile ? 'image' : 'text',
  };
  
  await setDoc(doc(db, 'chats', chatId, 'messages', messageId), message);
  
  await updateDoc(doc(db, 'chats', chatId), {
    lastMessage: text || 'Sent an image',
    lastMessageTime: serverTimestamp(),
  });
  
  return { ...message, id: messageId } as Message;
}

export function subscribeToMessages(chatId: string, callback: (messages: Message[]) => void): () => void {
  const messagesRef = collection(db, 'chats', chatId, 'messages');
  const q = query(messagesRef, orderBy('timestamp', 'asc'));
  
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp?.toDate() || new Date(),
    })) as Message[];
    callback(messages);
  });
  
  return unsubscribe;
}

export async function getUserChats(userId: string): Promise<Chat[]> {
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', userId),
    orderBy('lastMessageTime', 'desc')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate() || new Date(),
  })) as Chat[];
}

export function subscribeToChats(userId: string, callback: (chats: Chat[]) => void): () => void {
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', userId),
    orderBy('lastMessageTime', 'desc')
  );
  
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const chats = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
    })) as Chat[];
    callback(chats);
  });
  
  return unsubscribe;
}

export async function getAllUsers(): Promise<User[]> {
  const snapshot = await getDocs(collection(db, 'users'));
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    lastSeen: doc.data().lastSeen?.toDate(),
  })) as User[];
}

export function subscribeToUsers(callback: (users: User[]) => void): () => void {
  const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
    const users = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      lastSeen: doc.data().lastSeen?.toDate(),
    })) as User[];
    callback(users);
  });
  
  return unsubscribe;
}

export async function createGroup(currentUserId: string, participantIds: string[], groupName: string): Promise<string> {
  const chatId = uuidv4();
  
  await setDoc(doc(db, 'chats', chatId), {
    id: chatId,
    participants: participantIds,
    unreadCount: 0,
    isGroup: true,
    groupName,
    createdAt: serverTimestamp(),
  });
  
  return chatId;
}