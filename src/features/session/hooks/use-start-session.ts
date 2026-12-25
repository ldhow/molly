import { useRouter } from "expo-router";
import { useCallback, useRef } from "react";

import { getSpeciesDef } from "@/shared/creature/catalog";

import { useSessionStore } from "../store/session-store";
import type { CreatureSelection } from "../types";
import {
  requestNotificationPermission,
  scheduleCompletionNotification,
} from "../utils/notifications";

export function useStartSession() {
  const router = useRouter();
  const start = useSessionStore((s) => s.start);
  const starting = useRef(false);

  return useCallback(
    async (selection: CreatureSelection, plannedMinutes: number) => {
      if (starting.current) return;
      starting.current = true;
      try {
        // Ask BEFORE the clock starts. On Android the permission prompt puts
        // the app in the background, so asking mid-session could kill the
        // fish of someone who was only reading the prompt.
        const granted = await requestNotificationPermission();
        start(selection, plannedMinutes);
        if (granted) {
          const noun = getSpeciesDef(selection.speciesId).copy.noun;
          void scheduleCompletionNotification(plannedMinutes * 60, noun);
        }
        router.push("/session");
      } finally {
        starting.current = false;
      }
    },
    [router, start],
  );
}
