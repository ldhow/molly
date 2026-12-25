import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { db } from "@/db/client";
import { coinGrants, type CoinGrantRow, type NewCoinGrantRow } from "@/db/schema";

export const COIN_GRANTS_QUERY_KEY = ["coin-grants"] as const;

export function useCoinGrantsQuery() {
  return useQuery<CoinGrantRow[]>({
    queryKey: COIN_GRANTS_QUERY_KEY,
    queryFn: () => db.select().from(coinGrants),
  });
}

/** Writes one ledger row. Granting the same id twice pays once. */
export function useGrantCoinsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { errorMessage: "Couldn't add your coins." },
    mutationFn: async (grant: NewCoinGrantRow) => {
      await db.insert(coinGrants).values(grant).onConflictDoNothing();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: COIN_GRANTS_QUERY_KEY }),
  });
}
