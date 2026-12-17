import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  AppLanguage,
  CreatorPost,
  FireIntensity,
  FireplaceSettings,
  HearthMood,
  PostFileItem,
  RoomId,
  UserProfile,
} from './types';

export const ADMIN_EMAIL = 'mybackfactory@gmail.com';
export const ADMIN_AVATAR_URL = '/admin-avatar.svg';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function isVerifiedGoogleAdmin(user: User | null): boolean {
  if (!user) return false;
  const isGoogle = user.providerData?.some((p) => p.providerId === 'google.com');
  return Boolean(
    isGoogle &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === ADMIN_EMAIL
  );
}

export interface CloudUserAccountDoc {
  uid: string;
  displayName: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  avatarUrl: string;
  isAdmin: boolean;
  language: AppLanguage;
  roomId: RoomId;
  intensity: FireIntensity;
  mood: HearthMood;
  soundEnabled: boolean;
  volume: number;
  winterWind: boolean;
  snowfall: boolean;
  roomWarmth: number;
  treeLightsIntensity: number;
  favorites: string[];
  followingIds: string[];
  savedPostIds: string[];
  cozyMinutes: number;
  sessionsCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function registerCreatorWithEmail(params: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  birthDate: string;
}): Promise<User> {
  const cleanEmail = params.email.trim().toLowerCase();
  const fullName = `${params.firstName.trim()} ${params.lastName.trim()}`.trim().slice(0, 40);
  if (
    cleanEmail === ADMIN_EMAIL ||
    fullName.toLowerCase() === 'admin' ||
    params.firstName.trim().toLowerCase() === 'admin'
  ) {
    throw new Error('ADMIN_RESERVED');
  }
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
  await updateProfile(cred.user, { displayName: fullName });
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function signInCreatorWithEmail(email: string, password: string): Promise<User> {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail === ADMIN_EMAIL) {
    throw new Error('ADMIN_RESERVED');
  }
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return cred.user;
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) return;
  await sendEmailVerification(auth.currentUser);
}

export async function reloadCurrentUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  return auth.currentUser;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function sanitizeAccountFields(
  user: User,
  profile: UserProfile,
  settings: FireplaceSettings,
  favorites: string[],
  followingIds: string[],
  savedPostIds: string[]
) {
  const admin = isVerifiedGoogleAdmin(user);
  let safeName = (profile.name || 'Creator').trim().slice(0, 40) || 'Creator';
  if (admin) {
    safeName = 'Admin';
  } else if (safeName.toLowerCase() === 'admin') {
    safeName = 'Creator';
  }

  const safeAvatar = admin
    ? ADMIN_AVATAR_URL
    : (profile.avatarUrl || user.photoURL || '').slice(0, 220000);

  const safeFavorites = favorites
    .filter((f): f is string => typeof f === 'string' && f.length > 0)
    .map((f) => f.slice(0, 64))
    .slice(0, 20);

  const safeFollowing = followingIds
    .filter((f): f is string => typeof f === 'string' && f.length > 0)
    .map((f) => f.slice(0, 128))
    .slice(0, 50);

  const safeSavedPosts = savedPostIds
    .filter((f): f is string => typeof f === 'string' && f.length > 0)
    .map((f) => f.slice(0, 128))
    .slice(0, 50);

  const safeLang = /^(auto|[a-z]{2}(-[A-Z]{2})?)$/.test(settings.language)
    ? settings.language
    : 'auto';

  return {
    uid: user.uid,
    displayName: safeName,
    firstName: (profile.firstName || '').trim().slice(0, 40),
    lastName: (profile.lastName || '').trim().slice(0, 40),
    birthDate: (profile.birthDate || '').trim().slice(0, 20),
    avatarUrl: safeAvatar,
    isAdmin: admin,
    language: safeLang,
    roomId: settings.roomId,
    intensity: settings.intensity,
    mood: settings.mood,
    soundEnabled: Boolean(settings.soundEnabled),
    volume: Math.max(0, Math.min(1, Number(settings.volume) || 0)),
    winterWind: Boolean(settings.winterWind),
    snowfall: Boolean(settings.snowfall),
    roomWarmth: Math.max(0.3, Math.min(1, Number(settings.roomWarmth) || 0.78)),
    treeLightsIntensity: Math.max(0, Math.min(1, Number(settings.treeLightsIntensity) || 0.85)),
    favorites: safeFavorites,
    followingIds: safeFollowing,
    savedPostIds: safeSavedPosts,
    cozyMinutes: Math.max(0, Math.min(1000000, Math.floor(profile.cozyMinutes || 0))),
    sessionsCount: Math.max(0, Math.min(1000000, Math.floor(profile.sessionsCount || 1))),
  };
}

export async function syncPublicCreatorProfile(
  uid: string,
  displayName: string,
  avatarUrl: string,
  isAdmin: boolean
): Promise<void> {
  const path = `publicCreators/${uid}`;
  try {
    const ref = doc(db, 'publicCreators', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName,
        avatarUrl,
        isAdmin,
        followersCount: 0,
        downloadsCount: 0,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        avatarUrl,
        isAdmin,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserAccount(uid: string): Promise<CloudUserAccountDoc | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as CloudUserAccountDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserAccount(
  user: User,
  profile: UserProfile,
  settings: FireplaceSettings,
  favorites: string[],
  followingIds: string[],
  savedPostIds: string[]
): Promise<void> {
  const path = `users/${user.uid}`;
  const clean = sanitizeAccountFields(user, profile, settings, favorites, followingIds, savedPostIds);
  try {
    await setDoc(doc(db, 'users', user.uid), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await syncPublicCreatorProfile(user.uid, clean.displayName, clean.avatarUrl, clean.isAdmin);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserAccount(
  user: User,
  profile: UserProfile,
  settings: FireplaceSettings,
  favorites: string[],
  followingIds: string[],
  savedPostIds: string[]
): Promise<void> {
  const path = `users/${user.uid}`;
  const clean = sanitizeAccountFields(user, profile, settings, favorites, followingIds, savedPostIds);
  const { uid: _omitUid, ...updatableFields } = clean;
  void _omitUid;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      ...updatableFields,
      updatedAt: serverTimestamp(),
    });
    await syncPublicCreatorProfile(user.uid, clean.displayName, clean.avatarUrl, clean.isAdmin);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserAccountData(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function fetchPosts(maxCount = 30): Promise<CreatorPost[]> {
  const path = 'posts';
  try {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const createdAtTs = data.createdAt as Timestamp | undefined;
      return {
        id: data.id || d.id,
        authorId: data.authorId,
        authorName: data.authorName,
        authorAvatarUrl: data.authorAvatarUrl || '',
        authorIsAdmin: Boolean(data.authorIsAdmin),
        title: data.title,
        description: data.description,
        images: Array.isArray(data.images) ? data.images : [],
        fileCount: Number(data.fileCount) || 0,
        fileNames: Array.isArray(data.fileNames) ? data.fileNames : [],
        likesCount: Number(data.likesCount) || 0,
        downloadsCount: Number(data.downloadsCount) || 0,
        createdAtMs: createdAtTs ? createdAtTs.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPostFiles(postId: string): Promise<PostFileItem[]> {
  const path = `posts/${postId}/files`;
  try {
    const q = query(collection(db, 'posts', postId, 'files'), orderBy('order', 'asc'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PostFileItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishCreatorPost(params: {
  user: User;
  profile: UserProfile;
  title: string;
  description: string;
  images: string[];
  files: { name: string; mimeType: string; size: number; dataUrl: string; downloadUrl?: string }[];
}): Promise<CreatorPost> {
  const postId = makeSafeId('post');
  const postPath = `posts/${postId}`;
  const admin = isVerifiedGoogleAdmin(params.user);
  const authorName = admin
    ? 'Admin'
    : (params.profile.name || params.user.displayName || 'Creator').trim().slice(0, 40);
  const authorAvatarUrl = admin
    ? ADMIN_AVATAR_URL
    : (params.profile.avatarUrl || params.user.photoURL || '').slice(0, 220000);

  const safeImages = params.images.slice(0, 6).map((img) => img.slice(0, 240000));
  const safeFiles = params.files.slice(0, 20);
  const safeFileNames = safeFiles.map((f) => f.name.slice(0, 140) || 'file');

  try {
    await setDoc(doc(db, 'posts', postId), {
      id: postId,
      authorId: params.user.uid,
      authorName,
      authorAvatarUrl,
      authorIsAdmin: admin,
      title: params.title.trim().slice(0, 100),
      description: params.description.trim().slice(0, 2000),
      images: safeImages,
      fileCount: safeFiles.length,
      fileNames: safeFileNames,
      likesCount: 0,
      downloadsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (let i = 0; i < safeFiles.length; i++) {
      const f = safeFiles[i];
      const fileId = makeSafeId(`f${i}`);
      const filePath = `posts/${postId}/files/${fileId}`;
      try {
        const filePayload: Record<string, unknown> = {
          id: fileId,
          postId,
          authorId: params.user.uid,
          name: f.name.slice(0, 140),
          mimeType: (f.mimeType || 'application/octet-stream').slice(0, 100),
          size: Math.max(1, Math.min(26214400, f.size)),
          dataUrl: (f.dataUrl || '').slice(0, 980000),
          order: i,
          createdAt: serverTimestamp(),
        };
        if (f.downloadUrl) {
          filePayload.downloadUrl = f.downloadUrl.slice(0, 500);
        }
        await setDoc(doc(db, 'posts', postId, 'files', fileId), filePayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, filePath);
      }
    }

    return {
      id: postId,
      authorId: params.user.uid,
      authorName,
      authorAvatarUrl,
      authorIsAdmin: admin,
      title: params.title.trim().slice(0, 100),
      description: params.description.trim().slice(0, 2000),
      images: safeImages,
      fileCount: safeFiles.length,
      fileNames: safeFileNames,
      likesCount: 0,
      downloadsCount: 0,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, postPath);
  }
}

export async function deleteCreatorPost(postId: string): Promise<void> {
  const postPath = `posts/${postId}`;
  try {
    const filesSnap = await getDocs(query(collection(db, 'posts', postId, 'files'), limit(25)));
    for (const fileDoc of filesSnap.docs) {
      await deleteDoc(fileDoc.ref);
    }
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, postPath);
  }
}

export async function adjustPostLikesCount(postId: string, delta: 1 | -1): Promise<void> {
  const postPath = `posts/${postId}`;
  try {
    await updateDoc(doc(db, 'posts', postId), {
      likesCount: increment(delta),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, postPath);
  }
}

export async function adjustCreatorFollowers(creatorUid: string, delta: 1 | -1): Promise<void> {
  const path = `publicCreators/${creatorUid}`;
  try {
    const snap = await getDoc(doc(db, 'publicCreators', creatorUid));
    if (!snap.exists()) return;
    await updateDoc(doc(db, 'publicCreators', creatorUid), {
      followersCount: increment(delta),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordCreatorFileDownload(
  postId: string,
  authorId: string
): Promise<'firestore' | 'guest'> {
  if (auth.currentUser?.emailVerified) {
    await Promise.allSettled([
      updateDoc(doc(db, 'posts', postId), {
        downloadsCount: increment(1),
        updatedAt: serverTimestamp(),
      }),
      updateDoc(doc(db, 'publicCreators', authorId), {
        downloadsCount: increment(1),
        updatedAt: serverTimestamp(),
      }),
    ]);
    return 'firestore';
  }

  try {
    await fetch('/api/downloads/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorId, postId }),
    });
  } catch {
    // Non-fatal stats error
  }
  return 'guest';
}

export function subscribePublicCreatorStats(
  uid: string,
  onUpdate: (stats: { followersCount: number; downloadsCount: number }) => void
): () => void {
  const ref = doc(db, 'publicCreators', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate({ followersCount: 0, downloadsCount: 0 });
        return;
      }
      const data = snap.data();
      onUpdate({
        followersCount: Math.max(0, Number(data.followersCount) || 0),
        downloadsCount: Math.max(0, Number(data.downloadsCount) || 0),
      });
    },
    (error) => {
      console.error('Public creator stats error:', error);
    }
  );
}
