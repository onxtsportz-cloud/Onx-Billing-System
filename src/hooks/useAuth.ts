import { useState, useEffect } from 'react';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signOut, RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { auth } from '../lib/firebase';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const isMasterEmail = currentUser.email === 'onxtsportz@gmail.com';
        const isMasterPhone = currentUser.phoneNumber === '+919884674040' || currentUser.phoneNumber === '+919380861234';
        
        if (!isMasterEmail && !isMasterPhone) {
          await signOut(auth);
          setUser(null);
        } else {
          setUser(currentUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      login_hint: 'onxtsportz@gmail.com'
    });
    try {
      const result = await signInWithPopup(auth, provider);
      if (result.user.email !== 'onxtsportz@gmail.com') {
        await signOut(auth);
        throw new Error('Unauthorized. Only onxtsportz@gmail.com is allowed master access.');
      }
    } catch (error) {
      console.error("Login failed", error);
      throw error;
    }
  };

  const setupRecaptcha = (buttonId: string) => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, buttonId, {
        size: 'invisible'
      });
    }
  };

  const sendOtp = async (phoneNumber: string, buttonId: string): Promise<ConfirmationResult> => {
    setupRecaptcha(buttonId);
    const appVerifier = window.recaptchaVerifier;
    try {
      return await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
    } catch (error) {
      console.error("Failed to send OTP", error);
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = null;
      }
      throw error;
    }
  };

  const verifyOtp = async (confirmationResult: ConfirmationResult, otp: string) => {
    try {
      const result = await confirmationResult.confirm(otp);
      const isMasterPhone = result.user.phoneNumber === '+919884674040' || result.user.phoneNumber === '+919380861234';
      if (!isMasterPhone) {
        await signOut(auth);
        throw new Error('Unauthorized. Only master numbers are allowed.');
      }
    } catch (error) {
      console.error("Failed to verify OTP", error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return { user, loading, loginWithGoogle, sendOtp, verifyOtp, logout };
}

