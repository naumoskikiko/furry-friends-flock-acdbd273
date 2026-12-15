import AsyncStorage from "@react-native-async-storage/async-storage";

import { supabase } from "@/integrations/supabase/client";

import { acceptTerms, getMe } from "./api.gen";
import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

import { signIn, signOut, useSession as useStoredSession } from "./supabase-auth";

export { signOut };

// Accounts this run of the app has confirmed may be signed in on the phone. A session the phone merely kept from
// last time is not trusted until it is checked again: two-step sign-in may have been turned on since.
const allowed = new Set<string>();

/** The signed-in person, once their account is confirmed as one the phone may sign in. Until then it is loading. */
export function useSession(): { session: Session | null; loading: boolean } {
  const { session, loading } = useStoredSession();
  const userId = session?.user.id;
  const [, setChecked] = useState(0);

  useEffect(() => {
    if (!userId || allowed.has(userId)) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = async () => {
      try {
        const me = await getMe();
        if (stopped) return;
        if (me.twoFactorEnabled) {
          await signOut();
          return;
        }
        allowed.add(userId);
        setChecked((count) => count + 1);
      } catch {
        // No answer means no access yet; ask again shortly.
        if (!stopped) timer = setTimeout(() => void check(), 5000);
      }
    };
    void check();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [userId]);

  if (userId && !allowed.has(userId)) return { session: null, loading: true };
  return { session, loading };
}

// Someone who agreed to the terms while signing up, but has to confirm their email before the agreement can be saved.
const PENDING_TERMS_KEY = "petkeep.terms.pending";

const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Signs in with email and password. "two-step" means the account asks for a code the phone app can't take yet. */
export async function signInWithEmail(email: string, password: string): Promise<"ok" | "two-step"> {
  await signIn(email.trim(), password);
  try {
    const me = await getMe();
    if (me.twoFactorEnabled) {
      await signOut();
      return "two-step";
    }
    allowed.add(me.userId);
    const pending = await AsyncStorage.getItem(PENDING_TERMS_KEY);
    if (pending && sameEmail(pending, email)) {
      await acceptTerms();
      await AsyncStorage.removeItem(PENDING_TERMS_KEY);
    }
  } catch (error) {
    // Without that answer the two-step check has not run, so nobody stays signed in.
    await signOut();
    throw error;
  }
  return "ok";
}

/** Creates an account. "confirm-email" means a link was sent and the person signs in after opening it. */
export async function signUpWithEmail(name: string, email: string, password: string): Promise<"ok" | "confirm-email"> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { full_name: name.trim(), role: "user" } },
  });
  if (error) throw error;
  if (!data.session) {
    await AsyncStorage.setItem(PENDING_TERMS_KEY, email.trim());
    return "confirm-email";
  }
  await acceptTerms().catch(() => AsyncStorage.setItem(PENDING_TERMS_KEY, email.trim()));
  return "ok";
}

/** A sign-in or sign-up failure in plain words. */
export function authProblem(error: unknown): string {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("invalid login")) return "That email and password don't match.";
  if (message.includes("not confirmed")) return "Confirm your email first. We sent you a link when you signed up.";
  if (message.includes("already registered") || message.includes("already been registered")) return "There's already an account with this email. Sign in instead.";
  if (message.includes("password")) return "Choose a stronger password: at least 8 characters, and not one that is commonly used.";
  if (message.includes("email")) return "That email address doesn't look right.";
  if (message.includes("rate") || message.includes("too many")) return "Too many tries. Wait a minute, then try again.";
  return "That didn't work. Check your connection and try again.";
}
