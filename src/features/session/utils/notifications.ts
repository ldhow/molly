import { Platform } from "react-native";

import { DYING_NOTIFICATION_DELAY_S, NOTIFICATION_COPY } from "../constants";

/**
 * expo-notifications can throw at import time in Expo Go on Android (push
 * support was removed from Expo Go in SDK 53). Import lazily and degrade to
 * a no-op so the notification layer can never take the app down — sessions
 * work fine without notifications.
 */
type NotificationsModule = typeof import("expo-notifications");

let notificationsModule: NotificationsModule | null | undefined;

function getNotifications(): NotificationsModule | null {
  if (notificationsModule === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      notificationsModule = require("expo-notifications") as NotificationsModule;
    } catch {
      notificationsModule = null;
    }
  }
  return notificationsModule;
}

export function configureNotificationHandler() {
  try {
    const Notifications = getNotifications();
    if (!Notifications) return;
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Notifications unavailable — the app works without them.
  }
}

export async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;
  try {
    const Notifications = getNotifications();
    if (!Notifications) return;
    await Notifications.setNotificationChannelAsync("session", {
      name: "Focus sessions",
      importance: Notifications.AndroidImportance.HIGH,
    });
  } catch {
    // Notifications unavailable (e.g. simulator) — the app works without them.
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const Notifications = getNotifications();
    if (!Notifications) return false;
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

export async function scheduleCompletionNotification(secondsFromNow: number, noun: string) {
  try {
    const Notifications = getNotifications();
    if (!Notifications) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: NOTIFICATION_COPY.completedTitle,
        body: NOTIFICATION_COPY.completedBody(noun),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(secondsFromNow)),
        channelId: "session",
      },
    });
  } catch {
    // best-effort
  }
}

export async function scheduleDyingNotification(noun: string) {
  try {
    const Notifications = getNotifications();
    if (!Notifications) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: NOTIFICATION_COPY.dyingTitle(noun),
        body: NOTIFICATION_COPY.dyingBody,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: DYING_NOTIFICATION_DELAY_S,
        channelId: "session",
      },
    });
  } catch {
    // best-effort
  }
}

/**
 * Drops what is scheduled and what is already in the tray: a "gasping" warning
 * is wrong the moment the user is back. Only this feature sends notifications,
 * so clearing all of them is safe.
 */
export async function cancelAllSessionNotifications() {
  try {
    const Notifications = getNotifications();
    if (!Notifications) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  } catch {
    // best-effort
  }
}
