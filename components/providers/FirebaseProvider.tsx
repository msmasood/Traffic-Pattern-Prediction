"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import {
  handleFirestoreError,
  OperationType,
} from "@/lib/firestore-errors";
import {
  BLUEPRINT_LIMITS,
  sanitizeText,
  type CorridorId,
  type UserPersona,
  type UserProfileDoc,
  type WorkspaceTheme,
} from "@/lib/firestore-types";

export interface ProfileUpdateInput {
  displayName?: string;
  persona?: UserPersona;
  homeSector?: string;
  workSector?: string;
  preferredCorridor?: CorridorId;
  preferredTheme?: WorkspaceTheme;
  onboardingCompleted?: boolean;
}

interface FirebaseContextValue {
  user: User | null;
  profile: UserProfileDoc | null;
  authReady: boolean;
  profileLoading: boolean;
  authError: string | null;
  theme: WorkspaceTheme;
  setTheme: (next: WorkspaceTheme) => void;
  toggleTheme: () => void;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
  saveUserProfile: (updates: ProfileUpdateInput) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [theme, setThemeState] = useState<WorkspaceTheme>("dark");

  // Subscribe to Firebase Auth state once on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setProfileLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  // Load or initialize the user's private profile document once authenticated
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !user) return;
    let cancelled = false;

    async function loadOrCreateProfile() {
      setProfileLoading(true);
      const userPath = `users/${uid}`;
      const userRef = doc(db, "users", uid as string);

      try {
        const snap = await getDoc(userRef);
        if (cancelled) return;

        if (snap.exists()) {
          const data = snap.data() as UserProfileDoc;
          setProfile(data);
          setThemeState(data.preferredTheme === "light" ? "light" : "dark");
        } else {
          const fallbackName = sanitizeText(
            user?.displayName ||
              user?.email?.split("@")[0] ||
              "FlowTact Member",
            BLUEPRINT_LIMITS.displayNameMax
          );
          const safeEmail = sanitizeText(
            user?.email || "",
            BLUEPRINT_LIMITS.emailMax
          );
          const safePhoto = sanitizeText(
            user?.photoURL || "",
            BLUEPRINT_LIMITS.photoURLMax
          );

          const initialProfile: UserProfileDoc = {
            uid: uid as string,
            displayName: fallbackName || "FlowTact Member",
            email: safeEmail,
            photoURL: safePhoto,
            persona: "commuter",
            homeSector: "I-8 / Faizabad",
            workSector: "F-6 / Blue Area",
            preferredCorridor: "faizabad",
            preferredTheme: "dark",
            onboardingCompleted: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          await setDoc(userRef, initialProfile);
          if (!cancelled) {
            setProfile(initialProfile);
            setThemeState("dark");
          }
        }
      } catch (err) {
        if (!cancelled) {
          handleFirestoreError(err, OperationType.GET, userPath);
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    }

    void loadOrCreateProfile();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, user]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: string }).code)
          : "";
      if (code === "auth/popup-closed-by-user") {
        setAuthError("Sign-in window was closed before completing authentication.");
      } else if (code === "auth/popup-blocked") {
        setAuthError(
          "Your browser blocked the Google Sign-In popup. Please allow popups for this site and try again."
        );
      } else {
        setAuthError(
          err instanceof Error
            ? err.message
            : "Unable to sign in with Google right now."
        );
      }
    }
  }, []);

  const logOut = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setProfile(null);
  }, []);

  const saveUserProfile = useCallback(
    async (updates: ProfileUpdateInput) => {
      if (!user || !profile) return;
      const userPath = `users/${user.uid}`;
      const userRef = doc(db, "users", user.uid);

      const nextPayload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };

      const merged: UserProfileDoc = { ...profile };

      if (updates.displayName !== undefined) {
        const clean = sanitizeText(
          updates.displayName,
          BLUEPRINT_LIMITS.displayNameMax
        );
        if (clean.length >= 1) {
          nextPayload.displayName = clean;
          merged.displayName = clean;
        }
      }
      if (updates.persona !== undefined) {
        nextPayload.persona = updates.persona;
        merged.persona = updates.persona;
      }
      if (updates.homeSector !== undefined) {
        const clean = sanitizeText(
          updates.homeSector,
          BLUEPRINT_LIMITS.sectorMax
        );
        if (clean.length >= 2) {
          nextPayload.homeSector = clean;
          merged.homeSector = clean;
        }
      }
      if (updates.workSector !== undefined) {
        const clean = sanitizeText(
          updates.workSector,
          BLUEPRINT_LIMITS.sectorMax
        );
        if (clean.length >= 2) {
          nextPayload.workSector = clean;
          merged.workSector = clean;
        }
      }
      if (updates.preferredCorridor !== undefined) {
        nextPayload.preferredCorridor = updates.preferredCorridor;
        merged.preferredCorridor = updates.preferredCorridor;
      }
      if (updates.preferredTheme !== undefined) {
        nextPayload.preferredTheme = updates.preferredTheme;
        merged.preferredTheme = updates.preferredTheme;
        setThemeState(updates.preferredTheme);
      }
      if (updates.onboardingCompleted !== undefined) {
        nextPayload.onboardingCompleted = updates.onboardingCompleted;
        merged.onboardingCompleted = updates.onboardingCompleted;
      }

      try {
        await updateDoc(userRef, nextPayload);
        setProfile(merged);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }
    },
    [user, profile]
  );

  const setTheme = useCallback(
    (next: WorkspaceTheme) => {
      setThemeState(next);
      if (user && profile && profile.preferredTheme !== next) {
        void saveUserProfile({ preferredTheme: next });
      }
    },
    [user, profile, saveUserProfile]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        profile,
        authReady,
        profileLoading,
        authError,
        theme,
        setTheme,
        toggleTheme,
        signInWithGoogle,
        logOut,
        saveUserProfile,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error("useFirebase must be used within a FirebaseProvider");
  }
  return ctx;
}
