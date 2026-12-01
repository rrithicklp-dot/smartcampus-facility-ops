import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  onSnapshot,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  writeBatch,
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { Complaint, AppNotification } from '../types';
import { INITIAL_COMPLAINTS, INITIAL_NOTIFICATIONS } from '../data/mockData';

const COMPLAINTS_COLLECTION = 'complaints';
const NOTIFICATIONS_COLLECTION = 'notifications';
const USERS_COLLECTION = 'users';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper to recursively strip undefined fields so Firestore setDoc/updateDoc never fails
export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof data === 'object') {
    if (data instanceof Date) {
      return data;
    }
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(data)) {
      if (val !== undefined) {
        result[key] = sanitizeForFirestore(val);
      }
    }
    return result as T;
  }
  return data;
}

// Subscribe to real-time complaints (caller must only invoke when Firebase Auth user is signed in)
export function subscribeToComplaints(
  onUpdate: (complaints: Complaint[]) => void,
  onError?: (err: unknown) => void
) {
  if (!auth.currentUser) {
    return () => {};
  }

  const complaintsRef = collection(db, COMPLAINTS_COLLECTION);
  const q = query(complaintsRef, orderBy('createdAt', 'desc'));

  const unsubscribe = onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty) {
        try {
          for (const item of INITIAL_COMPLAINTS) {
            await setDoc(doc(db, COMPLAINTS_COLLECTION, item.id), sanitizeForFirestore(item));
          }
          onUpdate(INITIAL_COMPLAINTS);
        } catch (seedErr) {
          console.warn('Initial complaints seed skipped:', seedErr);
          onUpdate(INITIAL_COMPLAINTS);
        }
      } else {
        const list: Complaint[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as Complaint);
        });
        onUpdate(list);
      }
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, COMPLAINTS_COLLECTION);
      } catch {
        // Logged structured FirestoreErrorInfo above; fall back gracefully to local cache
      }
    }
  );

  return unsubscribe;
}

// Persist new or updated complaint to Firestore
export async function saveComplaintToFirestore(complaint: Complaint): Promise<void> {
  if (!auth.currentUser) return;
  const path = `${COMPLAINTS_COLLECTION}/${complaint.id}`;
  try {
    const docRef = doc(db, COMPLAINTS_COLLECTION, complaint.id);
    const cleaned = sanitizeForFirestore(complaint);
    await setDoc(docRef, cleaned, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Update specific complaint fields in Firestore
export async function updateComplaintInFirestore(
  complaintId: string,
  updates: Partial<Complaint>
): Promise<void> {
  if (!auth.currentUser) return;
  const path = `${COMPLAINTS_COLLECTION}/${complaintId}`;
  try {
    const docRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
    const cleaned = sanitizeForFirestore(updates);
    await updateDoc(docRef, cleaned as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Delete or withdraw complaint from Firestore
export async function deleteComplaintFromFirestore(complaintId: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `${COMPLAINTS_COLLECTION}/${complaintId}`;
  try {
    const docRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Subscribe to real-time notifications (caller must only invoke when Firebase Auth user is signed in)
export function subscribeToNotifications(
  onUpdate: (notifications: AppNotification[]) => void,
  onError?: (err: unknown) => void
) {
  if (!auth.currentUser) {
    return () => {};
  }

  const notifsRef = collection(db, NOTIFICATIONS_COLLECTION);
  const q = query(notifsRef, orderBy('timestamp', 'desc'));

  const unsubscribe = onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty) {
        try {
          for (const notif of INITIAL_NOTIFICATIONS) {
            await setDoc(doc(db, NOTIFICATIONS_COLLECTION, notif.id), sanitizeForFirestore(notif));
          }
          onUpdate(INITIAL_NOTIFICATIONS);
        } catch {
          onUpdate(INITIAL_NOTIFICATIONS);
        }
      } else {
        const list: AppNotification[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as AppNotification);
        });
        onUpdate(list);
      }
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, NOTIFICATIONS_COLLECTION);
      } catch {
        // Logged structured FirestoreErrorInfo above; fall back gracefully to local cache
      }
    }
  );

  return unsubscribe;
}

// Add or update notification
export async function saveNotificationToFirestore(notification: AppNotification): Promise<void> {
  if (!auth.currentUser) return;
  const path = `${NOTIFICATIONS_COLLECTION}/${notification.id}`;
  try {
    const docRef = doc(db, NOTIFICATIONS_COLLECTION, notification.id);
    const cleaned = sanitizeForFirestore(notification);
    await setDoc(docRef, cleaned, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Mark a single notification as read in Firestore
export async function markNotificationReadInFirestore(notificationId: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `${NOTIFICATIONS_COLLECTION}/${notificationId}`;
  try {
    await updateDoc(doc(db, NOTIFICATIONS_COLLECTION, notificationId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Mark all notifications as read in Firestore
export async function markAllNotificationsReadInFirestore(): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const snap = await getDocs(collection(db, NOTIFICATIONS_COLLECTION));
    const batch = writeBatch(db);
    snap.forEach((docSnap) => {
      if (!docSnap.data().read) {
        batch.update(docSnap.ref, { read: true });
      }
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, NOTIFICATIONS_COLLECTION);
  }
}

// Clear all notifications in Firestore
export async function clearNotificationsInFirestore(): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const snap = await getDocs(collection(db, NOTIFICATIONS_COLLECTION));
    const batch = writeBatch(db);
    snap.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, NOTIFICATIONS_COLLECTION);
  }
}

// Sync user profile to Firestore
export async function syncUserProfileToFirestore(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: string;
  photoURL?: string | null;
  rollNo?: string;
  department?: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const path = `${USERS_COLLECTION}/${user.uid}`;
  try {
    const docRef = doc(db, USERS_COLLECTION, user.uid);
    const cleaned = sanitizeForFirestore({
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || 'Campus User',
      role: user.role,
      avatarUrl: user.photoURL || '',
      rollNo: user.rollNo || '',
      department: user.department || '',
      updatedAt: new Date().toISOString(),
    });
    await setDoc(docRef, cleaned, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Get user profile from Firestore
export async function getUserProfileFromFirestore(uid: string): Promise<{
  uid: string;
  email?: string;
  displayName?: string;
  role?: string;
  avatarUrl?: string;
  rollNo?: string;
  department?: string;
} | null> {
  if (!auth.currentUser) return null;
  const path = `${USERS_COLLECTION}/${uid}`;
  try {
    const docRef = doc(db, USERS_COLLECTION, uid);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as {
        uid: string;
        email?: string;
        displayName?: string;
        role?: string;
        avatarUrl?: string;
        rollNo?: string;
        department?: string;
      };
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}
