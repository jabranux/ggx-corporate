// Transaction activity log (navigation spec §8) — generalizes
// `data/financialSecurity.ts`'s `SecurityLogEntry` shape (action/actor/
// timestamp) into a reusable, per-transaction, append-only log, separate
// from the parcel tracking timeline (`Transaction.timeline`).
//
// Two sources, merged by the service:
//  1. Seeded history derived from the transaction's own existing fields
//     (attribution.createdBy + lastUpdatedBy, timeline events) — this app has
//     no generic booking-edit/reschedule flow yet, so most history is
//     reconstructed rather than captured live (flagged as a known limitation
//     in the implementation plan rather than inventing new workflows).
//  2. Runtime entries appended at the few real mutation points that do exist
//     today (claim filing, cancellation — see `TransactionDetails.tsx`).
import type { Transaction, TimelineEvent } from './transactions';

export type ActivityActorRole = 'owner' | 'manager' | 'ggx_ops' | 'integration' | 'system';

export interface ActivityLogEntry {
  id: string;
  trackingNumber: string;
  action: string;
  actorName: string;
  actorRole: ActivityActorRole;
  /** Display timestamp — same loose string format the rest of this app's
   * mock transaction dates use (not a strict ISO contract). */
  timestamp: string;
  previousValue?: string;
  newValue?: string;
}

const KNOWN_OWNER_NAMES = new Set(['John Doe', 'Max Rodriguez', 'Jamie Cruz']);
const KNOWN_MANAGER_NAMES = new Set(['Mike Johnson', 'Sarah Williams', 'Rina Lopez']);

function roleForActorName(name: string | undefined): ActivityActorRole {
  if (!name) return 'system';
  if (name === 'GGX Operations') return 'ggx_ops';
  if (name.includes('(Storefront)') || name === 'Bulk Upload') return 'integration';
  if (KNOWN_OWNER_NAMES.has(name)) return 'owner';
  if (KNOWN_MANAGER_NAMES.has(name)) return 'manager';
  // An invited/accepted Manager's real name isn't in the fixed pool above —
  // default new/unknown human names to 'manager' rather than 'system'.
  return 'manager';
}

/** Runtime entries appended at real mutation points (claim/cancel, etc.). */
let RUNTIME_ENTRIES: ActivityLogEntry[] = [];

export function appendActivityLogEntry(entry: Omit<ActivityLogEntry, 'id'>): void {
  RUNTIME_ENTRIES = [
    ...RUNTIME_ENTRIES,
    { ...entry, id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` },
  ];
}

export function getRuntimeActivityLog(trackingNumber: string): ActivityLogEntry[] {
  return RUNTIME_ENTRIES.filter((e) => e.trackingNumber === trackingNumber);
}

function eventAction(event: TimelineEvent): string {
  return `Status updated — ${event.status}`;
}

/**
 * Reconstruct plausible history for a transaction that predates this log —
 * one "created" entry (Bulk upload creation vs. Booking creation) plus one
 * entry per existing timeline event, attributed to `lastUpdatedBy`.
 */
export function buildSeededActivityLog(t: Transaction): ActivityLogEntry[] {
  const createdByName = t.attribution.createdBy ?? 'Unknown';
  const entries: ActivityLogEntry[] = [
    {
      id: `${t.trackingNumber}-created`,
      trackingNumber: t.trackingNumber,
      action: t.batch ? 'Bulk upload creation' : 'Booking creation',
      actorName: createdByName,
      actorRole: roleForActorName(createdByName),
      timestamp: t.createdAt,
    },
  ];

  // `timeline` is newest-first; walk it oldest-first to build chronological
  // history, then the caller reverses the whole log back to newest-first.
  const chronological = [...t.timeline].reverse();
  for (const event of chronological) {
    entries.push({
      id: `${t.trackingNumber}-${event.status}-${event.date}`,
      trackingNumber: t.trackingNumber,
      action: eventAction(event),
      actorName: t.lastUpdatedBy,
      actorRole: roleForActorName(t.lastUpdatedBy),
      timestamp: event.date,
      newValue: event.status,
    });
  }
  return entries;
}
