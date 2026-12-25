import { coinBalance } from "@/shared/economy/coins";

import { useCoinGrantsQuery } from "./use-coin-grants";
import { useDecorQuery } from "./use-decor-query";
import { useSessionsQuery } from "./use-sessions-query";

/** Derived from three ledgers; invalidating any one of them refreshes it. */
export function useCoinBalance() {
  const { data: rows, isLoading: sessionsLoading } = useSessionsQuery();
  const { data: items, isLoading: decorLoading } = useDecorQuery();
  const { data: grants, isLoading: grantsLoading } = useCoinGrantsQuery();
  return {
    balance: coinBalance(rows ?? [], items ?? [], grants ?? []),
    isLoading: sessionsLoading || decorLoading || grantsLoading,
  };
}
