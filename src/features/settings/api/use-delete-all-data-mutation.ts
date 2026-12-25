import { useMutation, useQueryClient } from "@tanstack/react-query";
import Storage from "expo-sqlite/kv-store";

import { db } from "@/db/client";
import { coinGrants, decorItems, sessions } from "@/db/schema";
import { usePreferencesStore } from "@/shared/store/preferences-store";

/** Erases everything the app has stored and returns it to its first launch. */
export function useDeleteAllDataMutation() {
  const queryClient = useQueryClient();
  const resetPreferences = usePreferencesStore((s) => s.reset);
  return useMutation({
    meta: { errorMessage: "Couldn't delete your data. Please try again." },
    mutationFn: async () => {
      await db.transaction(async (tx) => {
        await tx.delete(sessions);
        await tx.delete(decorItems);
        await tx.delete(coinGrants);
      });
      await Storage.clear();
    },
    onSuccess: async () => {
      resetPreferences();
      await queryClient.invalidateQueries();
    },
  });
}
