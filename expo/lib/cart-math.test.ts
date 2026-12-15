import { expect, test } from "bun:test";

import { addProduct, formatMKD, itemCount, setQuantity, subtotal, type CartLine, type CartProduct } from "./cart-math";

const food: CartProduct = { productId: "food", name: "Dog food", price: 400, imageUrl: null, storeId: "s", storeName: "Store", stock: null };
const collar: CartProduct = { productId: "collar", name: "Dog collar", price: 300, imageUrl: null, storeId: "s", storeName: "Store", stock: 2 };

test("the subtotal is every price times its quantity, in MKD", () => {
  let lines: CartLine[] = [];
  lines = addProduct(lines, food).lines;
  lines = addProduct(lines, food).lines;
  lines = addProduct(lines, collar).lines;
  expect(itemCount(lines)).toBe(3);
  expect(subtotal(lines)).toBe(1100);
});

test("a cart never holds more of a product than the store has left", () => {
  let lines: CartLine[] = [];
  lines = addProduct(lines, collar).lines;
  lines = addProduct(lines, collar).lines;
  const third = addProduct(lines, collar);
  expect(third.added).toBe(false);
  expect(itemCount(third.lines)).toBe(2);
  expect(setQuantity(lines, "collar", 9)[0]?.quantity).toBe(2);
});

test("a sold-out product cannot be added", () => {
  expect(addProduct([], { ...collar, stock: 0 })).toEqual({ lines: [], added: false });
});

test("setting a quantity to zero takes the product out of the cart", () => {
  const lines = addProduct(addProduct([], food).lines, collar).lines;
  expect(setQuantity(lines, "food", 0).map((line) => line.productId)).toEqual(["collar"]);
});

test("amounts are written with thousands grouped and MKD after", () => {
  expect(formatMKD(900)).toBe("900 MKD");
  expect(formatMKD(1200)).toBe("1,200 MKD");
  expect(formatMKD(1234567.5)).toBe("1,234,567.50 MKD");
});

test("a cart drops to what the store has left once the store's stock goes down", () => {
  let lines: CartLine[] = [];
  for (let i = 0; i < 5; i++) lines = addProduct(lines, { ...collar, stock: 10 }).lines;
  expect(itemCount(lines)).toBe(5);
  const afterRestock = addProduct(lines, { ...collar, stock: 2 });
  expect(afterRestock.added).toBe(false);
  expect(afterRestock.lines[0]?.quantity).toBe(2);
  expect(afterRestock.lines[0]?.stock).toBe(2);
  expect(addProduct(lines, { ...collar, stock: 0 }).lines).toEqual([]);
});
