import type { RealtimeChannel } from "@supabase/supabase-js";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { supabase } from "@/integrations/supabase/client";

// One private channel per signed-in person, shared by every screen that listens. It carries no data: a ring only
// says "your messages changed", and the screen asks the backend again.
const listeners = new Set<() => void>();
let channel: RealtimeChannel | null = null;
let channelUser: string | null = null;

function ring() {
  for (const listener of [...listeners]) listener();
}

function open(userId: string) {
  if (channel && channelUser === userId) return;
  close();
  channelUser = userId;
  channel = supabase
    .channel(`user:${userId}`, { config: { private: true } })
    .on("broadcast", { event: "messages_changed" }, ring)
    // Rings missed while disconnected are never replayed, so every (re)connection counts as one.
    .subscribe((status) => {
      if (status === "SUBSCRIBED") ring();
    });
}

function close() {
  if (channel) supabase.removeChannel(channel).catch(() => {});
  channel = null;
  channelUser = null;
}

/** Calls `onRing` whenever the person's messages may have changed: a ring, a reconnection, or the app coming back. */
export function useMessagesDoorbell(userId: string | undefined, onRing: () => void) {
  const latest = useRef(onRing);
  latest.current = onRing;
  useEffect(() => {
    if (!userId) return;
    const listener = () => latest.current();
    listeners.add(listener);
    open(userId);
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") listener();
    });
    return () => {
      appState.remove();
      listeners.delete(listener);
      if (listeners.size === 0) close();
    };
  }, [userId]);
}
