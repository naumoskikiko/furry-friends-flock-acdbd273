// The rules of the cart: quantities, stock limits and the amount in MKD. Pure, so they are tested on their own.

export type CartLine = {
  productId: string;
  name: string;
  /** Per unit, in MKD. */
  price: number;
  imageUrl: string | null;
  storeId: string;
  storeName: string;
  /** Units the store has left; null when it does not count stock. */
  stock: number | null;
  quantity: number;
};

export type CartProduct = Omit<CartLine, "quantity">;

export const MAX_PER_PRODUCT = 99;

/** The most of one product a cart can hold: what the store has left, never more than 99. */
export function maxQuantity(stock: number | null): number {
  if (stock == null) return MAX_PER_PRODUCT;
  return Math.max(0, Math.min(MAX_PER_PRODUCT, Math.floor(stock)));
}

/** Adds one unit of a product, up to what the store has left. `added` is false when the cart already holds the limit. */
export function addProduct(lines: readonly CartLine[], product: CartProduct): { lines: CartLine[]; added: boolean } {
  const limit = maxQuantity(product.stock);
  const existing = lines.find((line) => line.productId === product.productId);
  const current = existing?.quantity ?? 0;
  if (current >= limit) {
    // Nothing can be added, but the store's latest price and stock still replace what the cart remembered.
    const refreshed = lines.flatMap((line) => {
      if (line !== existing) return [line];
      return limit <= 0 ? [] : [{ ...product, quantity: Math.min(current, limit) }];
    });
    return { lines: refreshed, added: false };
  }
  if (existing) {
    return {
      lines: lines.map((line) => (line === existing ? { ...product, quantity: current + 1 } : line)),
      added: true,
    };
  }
  return { lines: [...lines, { ...product, quantity: 1 }], added: true };
}

/** Sets a product's quantity within its limit; zero or less takes it out of the cart. */
export function setQuantity(lines: readonly CartLine[], productId: string, quantity: number): CartLine[] {
  return lines.flatMap((line) => {
    if (line.productId !== productId) return [line];
    const next = Math.min(Math.floor(quantity), maxQuantity(line.stock));
    return next <= 0 ? [] : [{ ...line, quantity: next }];
  });
}

export function itemCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/** The price of everything in the cart, in MKD, before delivery. */
export function subtotal(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
}

/** An amount the way PetKeep writes it: "1,200 MKD". */
export function formatMKD(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const [whole = "0", cents] = rounded.toString().split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${cents ? `${grouped}.${cents.padEnd(2, "0")}` : grouped} MKD`;
}
