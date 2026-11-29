/**
 * demoUsers — self-contained POC user directory for the server-side login
 * endpoint and Bridge identity mapping.
 *
 * Deliberately DUPLICATED from `src/app/data/mock/auth.mock.ts` rather than
 * imported: importing anything under `src/` into `api/` previously broke
 * serverless execution in production (transitively pulled in React's
 * AuthContext — see docs/migration/ggx-corporate-heyq-live-ticketing.md
 * §17.1's "Module Dependency" fix, which is why `demoIdentity.ts` — this
 * file's predecessor — inlined its identity map instead of importing one).
 * Keep both lists in sync by hand; adding a demo account means editing both.
 *
 * ── What this is / is not ────────────────────────────────────────────────
 * `verifyDemoCredentials` is the ONLY place a password is checked — it backs
 * `POST /api/auth/login` (`api/auth/login.ts`). `resolveQuickLoginUser` is
 * the ONLY place an opaque Quick Login scope is resolved — it backs
 * `POST /api/auth/quick-login` (`api/auth/quick-login.ts`), the Login page's
 * Quick Login cards, which send a scope string (`'main'` | `'subaccount'`)
 * instead of a password. Both routes are the only places a session token is
 * minted (see `session.ts`). `resolveBridgeIdentity` is the
 * ONLY place a verified session's Bridge identity is derived, and it always
 * re-reads the CURRENT table by id rather than trusting fields embedded in
 * an already-issued token — so removing/reassigning a demo account here
 * invalidates what any outstanding session for it can do, without needing a
 * token-revocation list. Still a fixed, non-sensitive, small POC account
 * set — not general-purpose auth. See the handoff doc's "Server-verified
 * support identity" section for the full boundary.
 */
import { timingSafeEqual } from 'node:crypto';

/** Product tier — see `AccountSegment` in `src/app/contexts/AuthContext.tsx`
 * (duplicated here for the same reason this whole file is duplicated: `api/`
 * cannot import from `src/`). */
export type AccountSegment = 'basic' | 'business_plus';

export interface DemoUser {
  id: string;
  email: string;
  password: string;
  role: 'admin' | 'manager';
  name: string;
  accountId: string;
  accountName: string;
  accountSegment: AccountSegment;
  /**
   * The account's real GGX Merchant ID (`G-######`) — the authoritative
   * identifier for this Business+ account, assigned by GGX (not by QuadX
   * Bridge). Resolved ONLY via `resolveMerchantId` below, used ONLY by
   * ticket creation (`api/support/tickets/index.ts`) so Bridge's Customer
   * Profile can key its canonical id off the real Merchant ID instead of
   * generating its own placeholder for these two live demo accounts
   * (Customer 360 enhancement, "authoritative identifier from the source
   * system" — see the HeyQ repo's
   * `server/supabaseBridge.ts#createCustomerTicketInSupabase`).
   *
   * Deliberately NOT part of `BridgeIdentity`: that type is spread
   * wholesale (`...identity`) into several different Bridge call bodies
   * (claims messages/sync, ticket messages, typing) whose contracts are
   * fixed and tested — adding a field there would leak into all of them,
   * not just ticket creation.
   */
  merchantId: string;
}

export interface BridgeIdentity {
  externalUserId: string;
  externalOrgId: string;
}

// Mutable (was `readonly`) so an accepted Account Access invitation
// (`POST /api/auth/accept-invitation`, below) can append a real, re-loginable
// demo credential for the new Manager — see `addDemoUser`'s docblock for the
// trust boundary this adds relative to the 3 original fixed accounts.
// In-memory only: resets on server restart, same as every other
// `SESSION_*`-style mock store in this codebase (e.g. `data/users.ts`).
let DEMO_USERS: DemoUser[] = [
  { id: 'user-admin-001', email: 'max@email.com', password: '!1234qwer', role: 'admin', name: 'Max Rodriguez', accountId: 'main', accountName: 'Main Account', merchantId: 'G-448219', accountSegment: 'business_plus' },
  { id: 'user-mgr-001', email: 'manager@email.com', password: '!1234qwer', role: 'manager', name: 'Rina Lopez', accountId: 'acme-luzon', accountName: 'Acme Luzon', merchantId: 'G-556042', accountSegment: 'business_plus' },
  { id: 'user-basic-001', email: 'basic@email.com', password: '!1234qwer', role: 'admin', name: 'Jamie Cruz', accountId: 'basic-jamie-cruz', accountName: "Jamie's Store", merchantId: 'G-990214', accountSegment: 'basic' },
];

/**
 * Register a new demo login credential, minted when a brand-new user accepts
 * an Account Access invitation (`handleAcceptInvitation` below).
 *
 * Trust note: every other function in this file resolves to one of the 3
 * FIXED accounts above, regardless of client input — this is the one place
 * that isn't true. Account Access invitations are frontend-only mock state
 * (`src/app/data/users.ts` / `basicUsers.ts`), which this `api/` module
 * cannot import (see this file's own docblock), so the server has no
 * independent way to verify which account a token belongs to; it trusts the
 * accountId/accountName/accountSegment the client resolved from the token
 * client-side. Acceptable for this POC's demo purposes (no real tenant data
 * at stake) but a real backend MUST validate the invitation and its target
 * account server-side before minting a credential this way.
 */
export function addDemoUser(user: DemoUser): void {
  DEMO_USERS = [...DEMO_USERS.filter((u) => u.email !== user.email), user];
}

/** True if the email already has a demo login (used to route the Accept
 * Invitation page to its "existing user" sign-in branch instead of the
 * new-user signup branch). */
export function demoUserExistsByEmail(email: string): boolean {
  return DEMO_USERS.some((u) => u.email.toLowerCase() === email.toLowerCase());
}

export type QuickLoginScope = 'main' | 'subaccount' | 'basic';

/**
 * Opaque scope → demo user id, for the Login page's "Main Account" /
 * "Subaccount" Quick Login cards. The frontend sends only the scope string
 * (`api/auth/quick-login.ts`); it never sees or holds the underlying email/
 * password — those stay server-side, same as every other credential in this
 * file. Keep in sync with `QUICK_LOGIN_ACCOUNTS` in `src/app/pages/Login.tsx`
 * (label/description only — no credentials there either).
 */
const QUICK_LOGIN_SCOPES: Readonly<Record<QuickLoginScope, string>> = {
  main: 'user-admin-001',
  subaccount: 'user-mgr-001',
  basic: 'user-basic-001',
};

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  // Compare against a same-length buffer even on a length mismatch so the
  // branch itself doesn't leak length via timing; the equality still fails.
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

/**
 * Verify an email + password pair against the POC demo directory. Returns
 * the matching `DemoUser` or `null` — never partial info on a near-miss.
 * Never logs the password.
 */
export function verifyDemoCredentials(email: unknown, password: unknown): DemoUser | null {
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) return null;
  const user = DEMO_USERS.find((u) => u.email === email);
  if (!user) return null;
  return timingSafeStringEqual(user.password, password) ? user : null;
}

/**
 * Map a VERIFIED session's stable user id to its Bridge identity, by looking
 * it up fresh in the current table. `userId` must already be authenticated
 * (i.e. come from a signature-verified `SessionPayload.sub`) — this function
 * does no verification of its own and must never be called with a
 * client-supplied id directly.
 */
export function resolveBridgeIdentity(userId: string): BridgeIdentity | null {
  const user = DEMO_USERS.find((u) => u.id === userId);
  if (!user) return null;
  return { externalUserId: user.email, externalOrgId: user.accountId };
}

/**
 * Server-verified Merchant ID for a VERIFIED session's user id — same
 * "never trust the client, always re-read the current table" rule as
 * `resolveDisplayName`/`resolveAccountName`. Used ONLY by ticket creation
 * (`api/support/tickets/index.ts`), never merged into `BridgeIdentity` —
 * see `DemoUser.merchantId`'s docblock for why.
 */
export function resolveMerchantId(userId: string): string | null {
  const user = DEMO_USERS.find((u) => u.id === userId);
  return user ? user.merchantId : null;
}

/**
 * Server-verified display name for a VERIFIED session's user id — same
 * "never trust the client, always re-read the current table" rule as
 * `resolveBridgeIdentity`. Used where a Bridge write carries a human-
 * readable "requested by" name (Ops Requests) that must not be spoofable
 * via the request body (Codex review finding).
 */
export function resolveDisplayName(userId: string): string | null {
  const user = DEMO_USERS.find((u) => u.id === userId);
  return user ? user.name : null;
}

/**
 * Server-verified subaccount/account name for a VERIFIED session's user id —
 * same rule as `resolveDisplayName`. Paired with `resolveBridgeIdentity`'s
 * `externalOrgId` (== `accountId`, e.g. `'main'` for the admin, `'acme-luzon'`
 * for the manager) to authoritatively label which account/subaccount a
 * server-enforced write belongs to, never a client-supplied label.
 */
export function resolveAccountName(userId: string): string | null {
  const user = DEMO_USERS.find((u) => u.id === userId);
  return user ? user.accountName : null;
}

/**
 * Resolve a Quick Login scope (`'main'` | `'subaccount'`) to its demo user,
 * for `POST /api/auth/quick-login`. Only the two fixed scopes above resolve
 * to anything; any other value (including a client-supplied user id) returns
 * `null` — this is not a general credential bypass, just a same-fixed-account
 * shortcut around typing the seeded email/password.
 */
export function resolveQuickLoginUser(scope: unknown): DemoUser | null {
  if (typeof scope !== 'string' || !(scope in QUICK_LOGIN_SCOPES)) return null;
  const userId = QUICK_LOGIN_SCOPES[scope as QuickLoginScope];
  return DEMO_USERS.find((u) => u.id === userId) ?? null;
}
