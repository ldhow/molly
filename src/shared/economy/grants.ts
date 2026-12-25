// What a grant is worth and what its ledger id is. Pure, so a script can check
// it; the rows are written by the mutations that earn them.

import type { CoinGrantRow, NewCoinGrantRow } from "@/db/schema";
import { toLocalDate } from "@/shared/lib/dates";

/** Paid for finishing a session, so buying decor never requires selling a pet. */
export const FOCUS_COINS_PER_MINUTE = 0.4;

/** An ad after a session pays about what the fish itself would sell for. */
const SESSION_AD_MIN_COINS = 15;

export const DAILY_AD_COINS = 30;
export const DAILY_AD_LIMIT = 3;

export function focusCoins(plannedMinutes: number): number {
  return Math.max(1, Math.round(plannedMinutes * FOCUS_COINS_PER_MINUTE));
}

export function sessionAdCoins(plannedMinutes: number): number {
  return Math.max(SESSION_AD_MIN_COINS, plannedMinutes);
}

export function focusGrant(
  sessionId: string,
  plannedMinutes: number,
  endedAt: number,
): NewCoinGrantRow {
  return {
    id: `focus:${sessionId}`,
    source: "focus",
    amount: focusCoins(plannedMinutes),
    grantedAt: endedAt,
    localDate: toLocalDate(endedAt),
  };
}

export function sessionAdGrant(
  sessionId: string,
  plannedMinutes: number,
  now: number,
): NewCoinGrantRow {
  return {
    id: `ad:${sessionId}`,
    source: "sessionAd",
    amount: sessionAdCoins(plannedMinutes),
    grantedAt: now,
    localDate: toLocalDate(now),
  };
}

/** How many of today's rewarded ads are left. */
export function dailyAdsLeft(grants: readonly CoinGrantRow[], now: number): number {
  const today = toLocalDate(now);
  const used = grants.filter((g) => g.source === "dailyAd" && g.localDate === today).length;
  return Math.max(0, DAILY_AD_LIMIT - used);
}

/** Null once today's limit is reached. */
export function dailyAdGrant(grants: readonly CoinGrantRow[], now: number): NewCoinGrantRow | null {
  const left = dailyAdsLeft(grants, now);
  if (left === 0) return null;
  const today = toLocalDate(now);
  return {
    id: `daily:${today}:${DAILY_AD_LIMIT - left}`,
    source: "dailyAd",
    amount: DAILY_AD_COINS,
    grantedAt: now,
    localDate: today,
  };
}
