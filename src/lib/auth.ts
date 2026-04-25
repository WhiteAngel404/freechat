'use client';

import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword as firebaseSignIn,
  createUserWithEmailAndPassword as firebaseSignUp,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth as firebaseAuth, db } from './firebase';

export interface UserData {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  online: boolean;
  lastSeen: Date;
}

export async function signInWithEmailAndPassword(email: string, password: string): Promise<FirebaseUser> {
  const result = await firebaseSignIn(firebaseAuth, email, password);
  await updateUserOnlineStatus(result.user.uid, true);
  return result.user;
}

export async function signUpWithEmailAndPassword(email: string, password: string, displayName: string): Promise<FirebaseUser> {
  const result = await firebaseSignUp(firebaseAuth, email, password);
  await firebaseUpdateProfile(result.user, { displayName });
  
  const userData: UserData = {
    uid: result.user.uid,
    email: result.user.email,
    displayName: displayName,
    photoURL: null,
    online: true,
    lastSeen: new Date(),
  };
  
  await setDoc(doc(db, 'users', result.user.uid), userData);
  return result.user;
}

export async function signOut(): Promise<void> {
  if (firebaseAuth.currentUser) {
    await updateUserOnlineStatus(firebaseAuth.currentUser.uid, false);
  }
  await firebaseSignOut(firebaseAuth);
}

export async function updateUserOnlineStatus(uid: string, online: boolean): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    online,
    lastSeen: serverTimestamp(),
  });
}

export { onAuthStateChanged };
export type { FirebaseUser as User };