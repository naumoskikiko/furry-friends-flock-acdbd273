import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { addProduct, setQuantity, type CartLine, type CartProduct } from "./cart-math";

// The cart lives on this phone, so it is there before any account and survives closing the app.
const STORAGE_KEY = "petkeep.cart.v1";

let lines: readonly CartLine[] = [];
const listeners = new Set<() => void>();

function commit(next: readonly CartLine[]) {
  lines = next;
  for (const listener of listeners) listener();
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
}

function isLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line["productId"] === "string" &&
    typeof line["name"] === "string" &&
    typeof line["price"] === "number" &&
    typeof line["storeId"] === "string" &&
    typeof line["storeName"] === "string" &&
    typeof line["quantity"] === "number" &&
    (line["imageUrl"] === null || typeof line["imageUrl"] === "string") &&
    (line["stock"] === null || typeof line["stock"] === "number")
  );
}

AsyncStorage.getItem(STORAGE_KEY)
  .then((raw) => {
    if (!raw) return;
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return;
    lines = saved.filter(isLine);
    for (const listener of listeners) listener();
  })
  .catch(() => {});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const read = () => lines;

export function useCart(): readonly CartLine[] {
  return useSyncExternalStore(subscribe, read, read);
}

/** Adds one of a product; false when the cart already holds all the store has left. */
export function addToCart(product: CartProduct): boolean {
  const result = addProduct(lines, product);
  // Kept even when nothing was added: a refused add can still lower a quantity to what the store has left.
  commit(result.lines);
  return result.added;
}

export function setCartQuantity(productId: string, quantity: number) {
  commit(setQuantity(lines, productId, quantity));
}

/** Puts the cart back as it was, for Undo. */
export function restoreCart(previous: readonly CartLine[]) {
  commit(previous);
}

export function cartSnapshot(): readonly CartLine[] {
  return lines;
}
