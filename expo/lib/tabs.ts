import type { AndroidSymbol, SFSymbol } from "expo-symbols";

export type AppTab = {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
};

// The one list both tab layouts map over, so Quick view and the phones cannot drift apart.
export const TABS: AppTab[] = [
  { name: "index", title: "Feed", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "explore", title: "Explore", sf: { default: "map", selected: "map.fill" }, md: "map", web: "map" },
  { name: "market", title: "Market", sf: { default: "bag", selected: "bag.fill" }, md: "shopping_bag", web: "shopping_bag" },
  {
    name: "chat",
    title: "Chat",
    sf: { default: "bubble.left.and.bubble.right", selected: "bubble.left.and.bubble.right.fill" },
    md: "forum",
    web: "forum",
  },
  { name: "profile", title: "Profile", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];
