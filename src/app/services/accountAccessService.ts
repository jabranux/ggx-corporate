/**
 * accountAccessService — Account Access (navigation spec §1-§7): inviting
 * people to book/manage deliveries on an account's behalf, independent of
 * Subaccounts. All functions are async to match a real API contract.
 *
 * Deliberately a thin layer over the existing per-tenant identity stores
 * (`data/users.ts` for Business+, `data/basicUsers.ts` for Basic) rather than
 * a third parallel user list — see those files' docblocks for why the two
 * tenants' identity spaces stay isolated.
 */
import {
  getUsers, setUsers, getSubaccountName, SUBACCOUNT_OPTIONS,
  type AppUser, type AccessStatus,
} from '../data/users';
import { getBasicUsers, setBasicUsers, BASIC_DEMO_ACCOUNT_ID } from '../data/basicUsers';
import { MAIN_ACCOUNT_ID } from '../data/accounts';
import { acceptInvitationAndLogin, type MockAuthUser } from './authService';

export type AccountSegment = 'basic' | 'business_plus';

export interface AccessServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

const INVITATION_TTL_DAYS = 7;

function store(segment: AccountSegment): { get: () => AppUser[]; set: (users: AppUser[]) => void } {
  return segment === 'basic'
    ? { get: getBasicUsers, set: setBasicUsers }
    : { get: getUsers, set: setUsers };
}

function generateToken(): string {
  return `inv_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/** Status as displayed/acted on right now — a 'pending' invitation past its
 * `expiresAt` reads as 'expired' without needing a background sweep. */
export function effectiveStatus(u: AppUser): AccessStatus {
  if (u.status === 'pending' && u.expiresAt && new Date(u.expiresAt).getTime() < Date.now()) return 'expired';
  return u.status ?? 'active';
}

/** Account options for the invite/assignment picker. Empty for Basic — it
 * has no Subaccounts hierarchy, so a Basic invite always grants the one
 * account implicitly (navigation spec §5). */
export function getAssignableAccountOptions(segment: AccountSegment): { id: string; name: string }[] {
  if (segment === 'basic') return [];
  return [{ id: MAIN_ACCOUNT_ID, name: 'Main Account' }, ...SUBACCOUNT_OPTIONS];
}

export function accountIdsToNames(segment: AccountSegment, ids: string[]): string[] {
  if (segment === 'basic') return ["Jamie's Store"];
  return ids.map((id) => (id === MAIN_ACCOUNT_ID ? 'Main Account' : getSubaccountName(id)));
}

/** Everyone with Account Access on this tenant — Owner + Managers — excluding
 * revoked rows (kept in storage for historical attribution, never surfaced
 * here; see `AppUser.status`'s docblock). */
export async function getAccountAccessList(segment: AccountSegment): Promise<AppUser[]> {
  return store(segment).get().filter((u) => u.status !== 'revoked');
}

export interface InviteManagerPayload {
  segment: AccountSegment;
  email: string;
  /** Ignored for `segment: 'basic'` — always resolves to that tenant's one account. */
  assignedAccountIds: string[];
}

/** Invite a new Manager by email only (navigation spec §5 — no name, no
 * role picker, no password set by the Owner). */
export async function inviteManager(payload: InviteManagerPayload): Promise<AccessServiceResult<AppUser>> {
  const email = payload.email.trim();
  if (!email) return { success: false, error: 'Email is required.' };
  const { get, set } = store(payload.segment);
  const existing = get().find((u) => u.email.toLowerCase() === email.toLowerCase() && u.status !== 'revoked');
  if (existing) return { success: false, error: `${email} already has access or a pending invitation.` };

  const assignedAccountIds = payload.segment === 'basic'
    ? [BASIC_DEMO_ACCOUNT_ID]
    : (payload.assignedAccountIds.length > 0 ? payload.assignedAccountIds : [MAIN_ACCOUNT_ID]);

  const now = new Date();
  const expiresAt = new Date(now.getTime() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const newUser: AppUser = {
    id: `${payload.segment}-inv-${Date.now()}`,
    name: email, // placeholder display name until the invite is accepted
    email,
    role: 'Manager',
    subaccounts: assignedAccountIds,
    status: 'pending',
    inviteToken: generateToken(),
    invitedAt: now.toISOString(),
    expiresAt,
  };
  set([...get(), newUser]);
  return { success: true, data: newUser };
}

export async function resendInvitation(segment: AccountSegment, userId: string): Promise<AccessServiceResult<AppUser>> {
  const { get, set } = store(segment);
  const users = get();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return { success: false, error: 'Invitation not found.' };
  const now = new Date();
  const updated: AppUser = {
    ...users[idx],
    status: 'pending',
    inviteToken: generateToken(),
    invitedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString(),
  };
  set(users.map((u, i) => (i === idx ? updated : u)));
  return { success: true, data: updated };
}

/** Cancel a pending/expired invitation — full removal, since no access was
 * ever granted and there is no history yet to preserve (unlike `revokeAccess`). */
export async function cancelInvitation(segment: AccountSegment, userId: string): Promise<AccessServiceResult<void>> {
  const { get, set } = store(segment);
  const user = get().find((u) => u.id === userId);
  if (!user) return { success: false, error: 'Invitation not found.' };
  const status = effectiveStatus(user);
  if (status !== 'pending' && status !== 'expired') {
    return { success: false, error: 'Only a pending or expired invitation can be cancelled.' };
  }
  set(get().filter((u) => u.id !== userId));
  return { success: true };
}

/** Revoke an active Manager's access — clears the account association but
 * keeps the record (never deletes it), so historical transaction/activity-log
 * attribution keeps resolving a name (navigation spec §5). */
export async function revokeAccess(segment: AccountSegment, userId: string): Promise<AccessServiceResult<void>> {
  const { get, set } = store(segment);
  const users = get();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return { success: false, error: 'User not found.' };
  if (users[idx].role === 'Admin') return { success: false, error: "The account Owner's access cannot be revoked." };
  const updated: AppUser = { ...users[idx], status: 'revoked', subaccounts: [] };
  set(users.map((u, i) => (i === idx ? updated : u)));
  return { success: true };
}

export async function updateAssignedAccounts(
  segment: AccountSegment,
  userId: string,
  accountIds: string[]
): Promise<AccessServiceResult<AppUser>> {
  const { get, set } = store(segment);
  const users = get();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return { success: false, error: 'User not found.' };
  const updated: AppUser = { ...users[idx], subaccounts: accountIds };
  set(users.map((u, i) => (i === idx ? updated : u)));
  return { success: true, data: updated };
}

export interface InvitationLookup {
  userId: string;
  segment: AccountSegment;
  email: string;
  assignedAccountIds: string[];
  expired: boolean;
}

/** Resolve an invitation token for the Accept Invitation page. Searches both
 * tenant stores — the token alone doesn't say which one. */
export async function findInvitationByToken(token: string): Promise<InvitationLookup | null> {
  for (const segment of ['business_plus', 'basic'] as const) {
    const user = store(segment).get().find((u) => u.inviteToken === token && u.status !== 'revoked');
    if (user) {
      return {
        userId: user.id,
        segment,
        email: user.email,
        assignedAccountIds: user.subaccounts ?? [],
        expired: effectiveStatus(user) === 'expired',
      };
    }
  }
  return null;
}

function accountContextFor(lookup: InvitationLookup): { accountId: string; accountName: string } {
  if (lookup.segment === 'basic') return { accountId: BASIC_DEMO_ACCOUNT_ID, accountName: "Jamie's Store" };
  const accountId = lookup.assignedAccountIds[0] ?? MAIN_ACCOUNT_ID;
  const accountName = accountId === MAIN_ACCOUNT_ID ? 'Main Account' : getSubaccountName(accountId);
  return { accountId, accountName };
}

export interface AcceptInvitationNewUserInput {
  firstName: string;
  lastName: string;
  password: string;
}

/**
 * New-user acceptance branch (navigation spec §5): verified email, collects
 * name + password, registers a real demo login (`acceptInvitationAndLogin`)
 * and marks the invitation active. If the email already has a login (a
 * concurrent accept, or the invite was actually meant for an existing user),
 * the login call 409s and the caller should fall back to the existing-user
 * sign-in branch instead.
 */
export async function acceptInvitationNewUser(
  token: string,
  input: AcceptInvitationNewUserInput
): Promise<AccessServiceResult<{ segment: AccountSegment; user: MockAuthUser }>> {
  const lookup = await findInvitationByToken(token);
  if (!lookup) return { success: false, error: 'This invitation link is invalid.' };
  if (lookup.expired) return { success: false, error: 'This invitation has expired. Ask the account owner to resend it.' };

  const fullName = `${input.firstName.trim()} ${input.lastName.trim()}`.trim();
  const { accountId, accountName } = accountContextFor(lookup);

  const loginResult = await acceptInvitationAndLogin({
    email: lookup.email,
    password: input.password,
    name: fullName,
    accountId,
    accountName,
    accountSegment: lookup.segment,
  });
  if (!loginResult.success || !loginResult.user) {
    return { success: false, error: loginResult.error ?? 'Could not create your account.' };
  }

  const { get, set } = store(lookup.segment);
  const users = get();
  const idx = users.findIndex((u) => u.id === lookup.userId);
  if (idx !== -1) {
    const updated: AppUser = {
      ...users[idx],
      name: fullName,
      status: 'active',
      acceptedAt: new Date().toISOString(),
      inviteToken: undefined,
    };
    set(users.map((u, i) => (i === idx ? updated : u)));
  }
  return { success: true, data: { segment: lookup.segment, user: loginResult.user } };
}

/**
 * Existing-user acceptance branch: the caller signs in separately with their
 * existing credentials (`loginMockUser`); this just attaches the invitation's
 * assignment once that succeeds.
 */
export async function acceptInvitationExistingUser(token: string): Promise<AccessServiceResult<{ segment: AccountSegment }>> {
  const lookup = await findInvitationByToken(token);
  if (!lookup) return { success: false, error: 'This invitation link is invalid.' };
  if (lookup.expired) return { success: false, error: 'This invitation has expired. Ask the account owner to resend it.' };

  const { get, set } = store(lookup.segment);
  const users = get();
  const idx = users.findIndex((u) => u.id === lookup.userId);
  if (idx === -1) return { success: false, error: 'This invitation link is invalid.' };
  const updated: AppUser = { ...users[idx], status: 'active', acceptedAt: new Date().toISOString(), inviteToken: undefined };
  set(users.map((u, i) => (i === idx ? updated : u)));
  return { success: true, data: { segment: lookup.segment } };
}
