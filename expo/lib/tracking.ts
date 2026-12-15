import { type Coords, distanceKm } from "./geo";

export type PlanState = { active: boolean; free: boolean; endsAt: string | null; ended: boolean };
export type Zone = Coords & { id: string; name: string; radius: number; active: boolean };
export type PlanOffer = { id: string; name: string; days: number; priceEur: number };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A date as people say it: "23 Apr 2027". */
export function dayText(iso: string): string {
  const date = new Date(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** One line on whether a tracker can be followed. */
export function planLine(plan: PlanState): string {
  if (plan.active) return plan.endsAt ? `Tracking on until ${dayText(plan.endsAt)}` : "Tracking on";
  return plan.ended ? "Plan ended" : "No plan yet";
}

/** How long ago a position was reported. */
export function agoText(iso: string, now = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? "1 day ago" : `${days} days ago`;
  return dayText(iso);
}

/** The safe zones that are switched on and that the pet is outside of. */
export function zonesLeft<T extends Zone>(at: Coords | undefined, zones: readonly T[]): T[] {
  if (!at) return [];
  return zones.filter((zone) => zone.active && distanceKm(at, zone) * 1000 > zone.radius);
}

/** A battery at or under 20% needs charging soon. */
export function batteryLow(percent: number | null): boolean {
  return percent !== null && percent <= 20;
}

/** The zone sizes on offer, in metres. */
export const ZONE_SIZES = [50, 100, 250, 500, 1000, 2000] as const;

export function sizeText(metres: number): string {
  return metres >= 1000 ? `${metres / 1000} km` : `${metres} m`;
}

export function priceText(eur: number): string {
  return `€${Number.isInteger(eur) ? eur : eur.toFixed(2)}`;
}

/** How much less the longer plan costs per day than the shortest one, in whole percent; 0 when it is not cheaper. */
export function savingPercent(offer: PlanOffer, offers: readonly PlanOffer[]): number {
  const base = offers.reduce<PlanOffer | undefined>((least, each) => (!least || each.days < least.days ? each : least), undefined);
  if (!base || base.id === offer.id || base.priceEur <= 0) return 0;
  const saved = 1 - offer.priceEur / offer.days / (base.priceEur / base.days);
  return saved > 0 ? Math.floor(saved * 100) : 0;
}
