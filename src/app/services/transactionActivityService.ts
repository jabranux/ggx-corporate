/**
 * transactionActivityService — Transaction Activity Log (navigation spec
 * §8), separate from the parcel tracking timeline. Async to match a real API
 * contract; backed by `data/transactionActivity.ts` (seeded history +
 * runtime-appended entries) for now.
 *
 * Append-only by design — no update/delete is exposed, matching the spec's
 * "must not be editable or deletable by Owners or Managers".
 */
import { getTransactionById } from './transactionService';
import {
  buildSeededActivityLog, getRuntimeActivityLog, appendActivityLogEntry,
  type ActivityLogEntry, type ActivityActorRole,
} from '../data/transactionActivity';

export type { ActivityLogEntry, ActivityActorRole };

/** Full activity log for a transaction, newest first. */
export async function getActivityLog(trackingNumber: string): Promise<ActivityLogEntry[]> {
  const transaction = await getTransactionById(trackingNumber);
  const seeded = transaction ? buildSeededActivityLog(transaction) : [];
  const runtime = getRuntimeActivityLog(trackingNumber);
  return [...seeded, ...runtime].reverse();
}

export interface RecordActivityInput {
  trackingNumber: string;
  action: string;
  actorName: string;
  actorRole: ActivityActorRole;
  previousValue?: string;
  newValue?: string;
}

/** Append a new entry at a real mutation point (claim filed, booking
 * cancelled, etc.) — never editable/deletable once recorded. */
export function recordActivity(input: RecordActivityInput): void {
  appendActivityLogEntry({ ...input, timestamp: new Date().toISOString() });
}
