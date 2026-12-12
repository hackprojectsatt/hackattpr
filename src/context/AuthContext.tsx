import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testFirestoreConnection,
} from '../lib/firebase.ts';
import { verifyBackendAuth } from '../lib/api.ts';
import type {
  ProfileAnalysis,
  Roadmap,
  RoadmapMilestone,
  StudentProfile,
  UserAccount,
  UserPrivateInfo,
} from '../types/index.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
  userAccount: UserAccount | null;
  privateInfo: UserPrivateInfo | null;
  studentProfile: StudentProfile | null;
  activeRoadmap: Roadmap | null;
  milestones: RoadmapMilestone[];
  latestAnalysis: ProfileAnalysis | null;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  reloadVerificationStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  setLatestAnalysis: (analysis: ProfileAnalysis | null) => void;
  setActiveRoadmapData: (roadmap: Roadmap | null, milestones: RoadmapMilestone[]) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [activeRoadmap, setActiveRoadmap] = useState<Roadmap | null>(null);
  const [milestones, setMilestones] = useState<RoadmapMilestone[]>([]);
  const [latestAnalysis, setLatestAnalysis] = useState<ProfileAnalysis | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  const loadUserRecords = useCallback(async (user: User) => {
    const uid = user.uid;
    try {
      const verified = await verifyBackendAuth().catch(() => null);
      setIsAdmin(Boolean(verified?.user?.isAdmin));

      const userRef = doc(db, 'users', uid);
      let userSnap;
      try {
        userSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      if (!userSnap.exists()) {
        const newAccount: UserAccount = {
          uid,
          displayName:
            user.displayName || (user.email ? user.email.split('@')[0] : '') || 'SCALE MAP Learner',
          accountType: 'student',
          onboardingCompleted: false,
          preferredTheme: 'dark',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(userRef, newAccount);
          setUserAccount(newAccount);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }
      } else {
        setUserAccount(userSnap.data() as UserAccount);
      }

      const privRef = doc(db, 'users', uid, 'private', 'info');
      try {
        const privSnap = await getDoc(privRef);
        if (!privSnap.exists() && user.email) {
          const newPriv: UserPrivateInfo = {
            uid,
            email: user.email,
            emailNotifications: true,
            weeklyDigest: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(privRef, newPriv);
          setPrivateInfo(newPriv);
        } else if (privSnap.exists()) {
          setPrivateInfo(privSnap.data() as UserPrivateInfo);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}/private/info`);
      }

      const profRef = doc(db, 'studentProfiles', uid);
      try {
        const profSnap = await getDoc(profRef);
        setStudentProfile(
          profSnap.exists() ? (profSnap.data() as StudentProfile) : null
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `studentProfiles/${uid}`);
      }

      const rmQuery = query(
        collection(db, 'roadmaps'),
        where('ownerId', '==', uid),
        where('status', '==', 'active'),
        limit(1)
      );
      try {
        const rmSnap = await getDocs(rmQuery);
        if (!rmSnap.empty) {
          const rmDoc = rmSnap.docs[0].data() as Roadmap;
          setActiveRoadmap(rmDoc);
          const msQuery = query(
            collection(db, 'roadmaps', rmDoc.id, 'milestones'),
            orderBy('orderIndex', 'asc'),
            limit(20)
          );
          const msSnap = await getDocs(msQuery);
          setMilestones(msSnap.docs.map((d) => d.data() as RoadmapMilestone));
        } else {
          setActiveRoadmap(null);
          setMilestones([]);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'roadmaps');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load user workspace.';
      setAuthError(msg);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (user) {
        await loadUserRecords(user);
      } else {
        setIsAdmin(false);
        setUserAccount(null);
        setPrivateInfo(null);
        setStudentProfile(null);
        setActiveRoadmap(null);
        setMilestones([]);
        setLatestAnalysis(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserRecords]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Email sign-in failed.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (displayName.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim() });
        }
        await sendEmailVerification(cred.user).catch(() => {});
        await loadUserRecords(cred.user);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Email sign-up failed.';
        setAuthError(msg);
        throw err;
      }
    },
    [loadUserRecords]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    setAuthError(null);
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('No signed-in user found.');
    }
    await sendEmailVerification(auth.currentUser);
  }, []);

  const reloadVerificationStatus = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setFirebaseUser(auth.currentUser);
    await loadUserRecords(auth.currentUser);
    return auth.currentUser.emailVerified;
  }, [loadUserRecords]);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const refreshUserData = useCallback(async () => {
    if (auth.currentUser) {
      await loadUserRecords(auth.currentUser);
    }
  }, [loadUserRecords]);

  const setActiveRoadmapData = useCallback(
    (roadmap: Roadmap | null, nextMilestones: RoadmapMilestone[]) => {
      setActiveRoadmap(roadmap);
      setMilestones(nextMilestones);
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        authReady,
        isAdmin,
        userAccount,
        privateInfo,
        studentProfile,
        activeRoadmap,
        milestones,
        latestAnalysis,
        authError,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        reloadVerificationStatus,
        logout,
        refreshUserData,
        setLatestAnalysis,
        setActiveRoadmapData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
