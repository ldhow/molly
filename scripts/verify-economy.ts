/**
 * Checks the coin ledger and the rules for when ads may appear:
 * `yarn verify:economy`. Pure functions only, no device needed.
 */
import type { CoinGrantRow, DecorItemRow, SessionRow } from "@/db/schema";
import { INTERSTITIAL_MIN_GAP_MS, shouldShowInterstitial } from "@/shared/ads/rules";
import { DECOR_CATALOG } from "@/shared/decor/catalog";
import { coinBalance } from "@/shared/economy/coins";
import {
  DAILY_AD_LIMIT,
  dailyAdGrant,
  dailyAdsLeft,
  focusCoins,
  focusGrant,
  sessionAdCoins,
  sessionAdGrant,
} from "@/shared/economy/grants";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name}${ok ? "" : ` got ${JSON.stringify(actual)}`}`);
}

const NOW = new Date(2026, 11, 25, 15).getTime();
const DAY = 24 * 60 * 60_000;

check("a 25-minute session pays 10", focusCoins(25), 10);
check("even the shortest session pays something", focusCoins(1), 1);
check("a session ad pays at least 15", sessionAdCoins(10), 15);
check("a session ad scales with the session", sessionAdCoins(90), 90);
check(
  "finishing and watching an ad are separate ledger rows",
  [focusGrant("a", 25, NOW).id, sessionAdGrant("a", 25, NOW).id],
  ["focus:a", "ad:a"],
);
check(
  "watching twice for one session is one row",
  sessionAdGrant("a", 25, NOW).id === sessionAdGrant("a", 25, NOW + 5).id,
  true,
);

const grants: CoinGrantRow[] = [];
for (let i = 0; i < 10; i++) {
  const grant = dailyAdGrant(grants, NOW);
  if (grant) grants.push(grant as CoinGrantRow);
}
check("daily ads stop at the limit", grants.length, DAILY_AD_LIMIT);
check("every daily grant has its own id", new Set(grants.map((g) => g.id)).size, DAILY_AD_LIMIT);
check("none left today", dailyAdsLeft(grants, NOW), 0);
check("all back tomorrow", dailyAdsLeft(grants, NOW + DAY), DAILY_AD_LIMIT);

check(
  "balance = sold fish + grants + resale - purchases",
  coinBalance(
    [{ soldPrice: 40 }, { soldPrice: null }] as SessionRow[],
    [{ pricePaid: 60, resalePrice: 30 }] as DecorItemRow[],
    [{ amount: 10 }, { amount: 25 }] as CoinGrantRow[],
  ),
  45,
);

const cheapest = Math.min(...DECOR_CATALOG.map((d) => d.price));
check(
  "the first decor is within a week of 25-minute sessions",
  cheapest <= focusCoins(25) * 7,
  true,
);

const base = {
  completed: true,
  completedSessions: 10,
  watchedRewarded: false,
  lastShownAt: 0,
  now: NOW,
};
check("a settled player may see an interstitial", shouldShowInterstitial(base), true);
check("never after a lost fish", shouldShowInterstitial({ ...base, completed: false }), false);
check(
  "never in the first sessions",
  shouldShowInterstitial({ ...base, completedSessions: 3 }),
  false,
);
check(
  "never right after a rewarded ad",
  shouldShowInterstitial({ ...base, watchedRewarded: true }),
  false,
);
check(
  "never twice within the gap",
  shouldShowInterstitial({ ...base, lastShownAt: NOW - INTERSTITIAL_MIN_GAP_MS + 1 }),
  false,
);

console.log(failures ? `${failures} failed` : "All economy checks passed.");
process.exit(failures ? 1 : 0);
