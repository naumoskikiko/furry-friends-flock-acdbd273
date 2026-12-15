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
  { name: "profile", title: "Profile", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];
