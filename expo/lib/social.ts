import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { DEFAULT_FOLLOWING } from "./feed-data";

// Hearts and follows are answered at once and kept on this phone.
type SocialState = { liked: readonly string[]; following: readonly string[] };

const STORAGE_KEY = "petkeep.social.v1";

let state: SocialState = { liked: [], following: DEFAULT_FOLLOWING };
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function setState(next: SocialState) {
  state = next;
  emit();
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

AsyncStorage.getItem(STORAGE_KEY)
  .then((raw) => {
    if (!raw) return;
    const saved: unknown = JSON.parse(raw);
    if (typeof saved !== "object" || saved === null) return;
    const { liked, following } = saved as { liked?: unknown; following?: unknown };
    state = {
      liked: isStringList(liked) ? liked : state.liked,
      following: isStringList(following) ? following : state.following,
    };
    emit();
  })
  .catch(() => {});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getState = () => state;

export function useSocial(): SocialState {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function toggle(list: readonly string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function setLiked(postId: string, liked: boolean) {
  if (state.liked.includes(postId) === liked) return;
  setState({ ...state, liked: toggle(state.liked, postId) });
}

export function setFollowing(personId: string, following: boolean) {
  if (state.following.includes(personId) === following) return;
  setState({ ...state, following: toggle(state.following, personId) });
}
