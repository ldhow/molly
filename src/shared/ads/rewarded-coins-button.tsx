import { useEffect, useRef } from "react";

import type { NewCoinGrantRow } from "@/db/schema";
import { Button } from "@/shared/components/button";
import { useGrantCoinsMutation } from "@/shared/hooks/use-coin-grants";

import { useRewarded } from "./use-rewarded";

type Props = {
  amount: number;
  /** Called when the ad has been watched. Null grants nothing. */
  buildGrant: () => NewCoinGrantRow | null;
  onEarned?: () => void;
};

/**
 * Offers coins for watching an ad. It can only be pressed once an ad is
 * actually loaded, and it goes away when there is none to show.
 */
export function RewardedCoinsButton({ amount, buildGrant, onEarned }: Props) {
  const { status, show, load, earned } = useRewarded(true);
  const grantCoins = useGrantCoinsMutation();

  const paid = useRef(false);
  useEffect(() => {
    if (!earned) {
      paid.current = false;
      return;
    }
    if (paid.current) return;
    paid.current = true;
    const grant = buildGrant();
    if (grant) grantCoins.mutate(grant);
    onEarned?.();
  }, [earned, buildGrant, grantCoins, onEarned]);

  useEffect(() => {
    if (status === "closed") load();
  }, [status, load]);

  // Holding the space while it loads keeps the buttons around it from moving
  // under a finger, which is how ads get tapped by accident.
  if (status === "loading") {
    return <Button variant="secondary" label="Finding an ad…" onPress={() => {}} disabled />;
  }
  if (status !== "loaded") return null;
  return (
    <Button
      variant="secondary"
      icon="play"
      label={`Watch an ad for ${amount} coins`}
      onPress={() => show()}
    />
  );
}
