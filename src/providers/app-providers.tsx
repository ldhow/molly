// Composes every app-wide provider, and — the part that matters for the
// architecture — is the ONE place where the notifier port is bound to a
// concrete mechanism.

import { focusManager, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, type PropsWithChildren } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { ToastHost } from "@/shared/components/toast-host";
import { setNotifier, type NotifierFn } from "@/shared/lib/notifier";
import { useToastStore } from "@/shared/store/toast-store";

import { queryClient } from "./query-client";

// Bind the port: the user hears about failures, and about successes that asked
// to be announced through `meta.successMessage`.
const appNotifier: NotifierFn = ({ message }) => useToastStore.getState().show(message);

setNotifier(appNotifier);

/** Keep TanStack Query's focus tracking honest on native (there is no window). */
function useAppStateFocus() {
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status: AppStateStatus) => {
      focusManager.setFocused(status === "active");
    });
    return () => subscription.remove();
  }, []);
}

// No online manager: this app's data source is local SQLite, so pausing
// queries while offline would be wrong.

export function AppProviders({ children }: PropsWithChildren) {
  useAppStateFocus();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        {children}
        <ToastHost />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
