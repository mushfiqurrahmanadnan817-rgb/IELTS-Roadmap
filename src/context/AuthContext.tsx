import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  generateAccountId,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import { DEFAULT_LEARNER_STATE } from '../data/content';
import type { UserProfile } from '../types/ielts';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  bornomalaUrl: string;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  completeOnboarding: (data: {
    fullName: string;
    mobileNumber: string;
    institution: string;
  }) => Promise<void>;
  updateProfileInfo: (data: {
    fullName: string;
    mobileNumber: string;
    institution: string;
    proficiencyLevel?: UserProfile['proficiencyLevel'];
  }) => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveBornomalaUrl: (url: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function applyBornomalaFontFace(url: string) {
  const existing = document.getElementById('bornomala-font-style');
  if (!url.trim()) {
    existing?.remove();
    return;
  }
  const cleanUrl = url.trim().replace(/"/g, '');
  const format = cleanUrl.toLowerCase().endsWith('.woff2')
    ? 'woff2'
    : cleanUrl.toLowerCase().endsWith('.woff')
      ? 'woff'
      : 'truetype';
  const css = `
    @font-face {
      font-family: "Bornomala";
      src: url("${cleanUrl}") format("${format}");
      font-weight: 400 700;
      font-style: normal;
      font-display: swap;
    }
  `;
  if (existing) {
    existing.textContent = css;
  } else {
    const style = document.createElement('style');
    style.id = 'bornomala-font-style';
    style.textContent = css;
    document.head.appendChild(style);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [bornomalaUrl, setBornomalaUrl] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const isAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  // Load Bornomala font configuration globally before login too
  useEffect(() => {
    testConnection();
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'appSettings', 'typography'));
        if (snap.exists()) {
          const url = String(snap.data().bornomalaFontUrl || '');
          setBornomalaUrl(url);
          applyBornomalaFontFace(url);
        }
      } catch {
        // Public settings doc may not exist yet before admin saves font URL
      }
    })();
  }, []);

  const loadProfile = async (firebaseUser: User) => {
    const path = `users/${firebaseUser.uid}`;
    try {
      const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        setProfile(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthError(null);
      if (u) {
        try {
          await loadProfile(u);
        } catch (err) {
          console.error(err);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in with Google right now.'
      );
    }
  };

  const completeOnboarding = async (data: {
    fullName: string;
    mobileNumber: string;
    institution: string;
  }) => {
    if (!user || !user.email) {
      throw new Error('Please sign in with Google first.');
    }
    const now = new Date().toISOString();
    const newProfile: UserProfile = {
      uid: user.uid,
      accountId: generateAccountId(),
      fullName: data.fullName.trim().slice(0, 120),
      mobileNumber: data.mobileNumber.trim().slice(0, 32),
      email: user.email.trim().slice(0, 160),
      institution: data.institution.trim().slice(0, 180),
      onboardingComplete: true,
      status: 'active',
      proficiencyLevel: 'B1',
      targetBand: DEFAULT_LEARNER_STATE.targetBand,
      streakDays: 1,
      xp: 100,
      languageHint: 'en-bn',
      diagnosticComplete: 4,
      skillBands: DEFAULT_LEARNER_STATE.skillBands,
      bandHistory: DEFAULT_LEARNER_STATE.bandHistory,
      activeStudyDays: [new Date().getDate()],
      completedReadingIds: [],
      completedListeningIds: [],
      completedGrammarIds: [],
      roadmapHeadline: DEFAULT_LEARNER_STATE.roadmapHeadline,
      roadmapAdviceBangla: DEFAULT_LEARNER_STATE.roadmapAdviceBangla,
      roadmapTasks: DEFAULT_LEARNER_STATE.roadmapTasks,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'users', user.uid), newProfile);
      await setDoc(doc(db, 'leaderboard', user.uid), {
        uid: user.uid,
        displayName: newProfile.fullName.slice(0, 80),
        initials: newProfile.fullName
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
          .slice(0, 2) || 'ST',
        overallBand: 6.5,
        xp: newProfile.xp,
        streakDays: newProfile.streakDays,
        updatedAt: now,
      });
      setProfile(newProfile);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  const updateProfileInfo = async (data: {
    fullName: string;
    mobileNumber: string;
    institution: string;
    proficiencyLevel?: UserProfile['proficiencyLevel'];
  }) => {
    if (!user || !profile) return;
    const now = new Date().toISOString();
    const updated: Partial<UserProfile> = {
      fullName: data.fullName.trim().slice(0, 120),
      mobileNumber: data.mobileNumber.trim().slice(0, 32),
      institution: data.institution.trim().slice(0, 180),
      ...(data.proficiencyLevel ? { proficiencyLevel: data.proficiencyLevel } : {}),
      updatedAt: now,
    };
    try {
      await updateDoc(doc(db, 'users', user.uid), updated);
      setProfile({ ...profile, ...updated });
      await updateDoc(doc(db, 'leaderboard', user.uid), {
        displayName: updated.fullName!.slice(0, 80),
        initials: updated.fullName!
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
          .slice(0, 2) || 'ST',
        updatedAt: now,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const refreshProfile = async () => {
    if (!user) return;
    await loadProfile(user);
  };

  const saveBornomalaUrl = async (url: string) => {
    const clean = url.trim().slice(0, 1000);
    try {
      await setDoc(
        doc(db, 'appSettings', 'typography'),
        {
          bornomalaFontUrl: clean,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setBornomalaUrl(clean);
      applyBornomalaFontFace(clean);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'appSettings/typography');
    }
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        bornomalaUrl,
        authError,
        signInWithGoogle,
        completeOnboarding,
        updateProfileInfo,
        refreshProfile,
        saveBornomalaUrl,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
