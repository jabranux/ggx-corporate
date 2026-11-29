// Basic tenant's Account Access identity store. Deliberately separate from
// `data/users.ts` (the Business+ identity space) — Basic has no Subaccounts
// hierarchy, has exactly one operational account (its own), and this mock app
// only ever models a single Basic tenant, so a Basic-invited Manager must
// never show up in Business+'s Subaccount/Users & Permissions pickers or vice
// versa (same tenant-isolation rule `isBasicAccountId()` enforces for
// transactions/earnings — see `docs/service_layer_rules.md`).
import type { AppUser } from './users';
import { loadState, saveState } from '../lib/storage';

/**
 * This mock app models exactly one Basic tenant — see `api/_lib/demoUsers.ts`
 * and `data/accounts.ts`'s `ACCOUNTS` map, where this is the Basic account's
 * stable id (not the Business+ `MAIN_ACCOUNT_ID` sentinel, which is a
 * different, unrelated id scheme for a different tier).
 */
export const BASIC_DEMO_ACCOUNT_ID = 'basic-jamie-cruz';

export const INITIAL_BASIC_USERS: AppUser[] = [
  { id: 'basic-1', name: 'Jamie Cruz', email: 'basic@email.com', role: 'Admin', status: 'active' },
  // Demo seed: one pending invitation so the Basic Account Access page has a
  // realistic state to show without manual setup.
  {
    id: 'basic-2',
    name: 'Pending Invite',
    email: 'pending.basic.manager@email.com',
    role: 'Manager',
    subaccounts: [BASIC_DEMO_ACCOUNT_ID],
    status: 'pending',
    inviteToken: 'demo-basic-pending-token',
    invitedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

const STORAGE_KEY = 'basicUsers';

let SESSION_BASIC_USERS: AppUser[] = loadState<AppUser[]>(STORAGE_KEY, INITIAL_BASIC_USERS);

export function getBasicUsers(): AppUser[] {
  return SESSION_BASIC_USERS;
}

export function setBasicUsers(users: AppUser[]): void {
  SESSION_BASIC_USERS = users;
  saveState(STORAGE_KEY, SESSION_BASIC_USERS);
}
