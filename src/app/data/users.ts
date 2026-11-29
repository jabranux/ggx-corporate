// Shared user data module. Consumed by UsersPermissions, SubAccountSettings,
// SubAccounts, and Account Access. Module-level mutable state, persisted to
// localStorage (like SubAccountContext) so an Account Access invitation link
// survives a reload/new tab in the SAME browser — accepting it in a
// genuinely different browser/device isn't possible without a real backend
// (no server-side store exists for this mock), a known limitation.
import { loadState, saveState } from '../lib/storage';

export type Role = 'Admin' | 'Manager';

/**
 * Account Access status (navigation spec §4). 'revoked' is an internal state
 * only — a revoked Manager's record is kept (never deleted, so historical
 * attribution/activity-log entries keep resolving a name) but filtered out of
 * the Account Access list, which only ever surfaces active/pending/expired.
 */
export type AccessStatus = 'active' | 'pending' | 'expired' | 'revoked';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  /**
   * Canonical subaccount IDs this Manager is assigned to. 'main' represents
   * the Main Account (used when Subaccounts is disabled, or for an Owner).
   * Uses IDs (not names) for all matching/filtering logic.
   * Absent for Admin.
   */
  subaccounts?: string[];
  /** Account Access status. Absent/undefined is treated as 'active' (pre-invite-flow seed rows, and the Owner). */
  status?: AccessStatus;
  /** Single-use invitation token; present only while status is 'pending' or 'expired'. */
  inviteToken?: string;
  invitedAt?: string;
  expiresAt?: string;
  acceptedAt?: string;
}

/** Canonical subaccount options. IDs must match data/accounts.ts. */
export const SUBACCOUNT_OPTIONS: { id: string; name: string }[] = [
  { id: 'acme-corporation', name: 'Acme Corporation' },
  { id: 'acme-luzon',       name: 'Acme Luzon' },
  { id: 'acme-visayas',     name: 'Acme Visayas' },
];

/** Resolve a subaccount ID to its display name. Falls back to the raw ID. */
export function getSubaccountName(id: string): string {
  return SUBACCOUNT_OPTIONS.find((s) => s.id === id)?.name ?? id;
}

export const MAX_MANAGERS_PER_SUBACCOUNT = 2;

/**
 * Initial seed.
 * Mike Johnson is assigned to both subaccounts (by ID) to demonstrate
 * multi-subaccount Manager capability.
 */
export const INITIAL_USERS: AppUser[] = [
  { id: '1', name: 'John Doe',       email: 'john@acme.com',  role: 'Admin',   status: 'active' },
  { id: '2', name: 'Mike Johnson',   email: 'mike@acme.com',  role: 'Manager', subaccounts: ['acme-corporation', 'acme-luzon'], status: 'active' },
  { id: '3', name: 'Sarah Williams', email: 'sarah@acme.com', role: 'Manager', subaccounts: ['acme-luzon'], status: 'active' },
  // Account Access demo seed — a pending and an expired invitation so the
  // page has realistic states to show without any manual setup.
  { id: '4', name: 'Pending Invite', email: 'pending.manager@acme.com', role: 'Manager', subaccounts: ['acme-corporation'], status: 'pending', inviteToken: 'demo-pending-token', invitedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString() },
  { id: '5', name: 'Expired Invite', email: 'expired.manager@acme.com', role: 'Manager', subaccounts: ['acme-luzon'], status: 'expired', inviteToken: 'demo-expired-token', invitedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(), expiresAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() },
];

const STORAGE_KEY = 'users';

// Module-level mutable state so all pages share the same user list; persisted
// so it survives a reload (see module docblock above).
let SESSION_USERS: AppUser[] = loadState<AppUser[]>(STORAGE_KEY, INITIAL_USERS);

export function getUsers(): AppUser[] {
  return SESSION_USERS;
}

export function setUsers(users: AppUser[]): void {
  SESSION_USERS = users;
  saveState(STORAGE_KEY, SESSION_USERS);
}

/** All Managers assigned to a given subaccount (by canonical id). */
export function getManagersForSubaccount(subaccountId: string): AppUser[] {
  return SESSION_USERS.filter(
    (u) => u.role === 'Manager' && u.subaccounts?.includes(subaccountId)
  );
}

/** Count of Managers assigned to a subaccount, optionally excluding one user. */
export function getSubaccountManagerCount(
  subaccountId: string,
  excludeUserId?: string
): number {
  return SESSION_USERS.filter(
    (u) =>
      u.role === 'Manager' &&
      u.subaccounts?.includes(subaccountId) &&
      u.id !== excludeUserId
  ).length;
}
