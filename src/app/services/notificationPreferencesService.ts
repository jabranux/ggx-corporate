/**
 * notificationPreferencesService — personal notification preferences
 * (navigation spec §9: "Notification preferences should be personal to each
 * user, rather than shared across the account"). Persisted per-user in
 * localStorage, keyed by email — same per-person key `NotificationViewer`
 * uses for read state (`data/notifications.ts`'s `userKey`).
 *
 * Previously `AccountSettings.tsx` held these as local-only `useState` with
 * a faked 600ms save and no persistence at all — a real gap fixed here.
 */
import { loadState, saveState } from '../lib/storage';

export interface NotificationPreferences {
  delivery: boolean;
  billing: boolean;
  weekly: boolean;
  marketing: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  delivery: true,
  billing: true,
  weekly: true,
  marketing: false,
};

function keyFor(userKey: string): string {
  return `notifPrefs:${userKey}`;
}

export async function getNotificationPreferences(userKey: string): Promise<NotificationPreferences> {
  return loadState<NotificationPreferences>(keyFor(userKey), DEFAULT_NOTIFICATION_PREFERENCES);
}

export async function saveNotificationPreferences(
  userKey: string,
  prefs: NotificationPreferences
): Promise<void> {
  saveState(keyFor(userKey), prefs);
}
