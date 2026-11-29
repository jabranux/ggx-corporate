import { useAuth } from '../contexts/AuthContext';
import { useSubAccounts } from '../contexts/SubAccountContext';

/**
 * Effective account scope id for data fetching, combining the authenticated
 * user (the single source of truth for role + scoped account id) with the Main
 * Account view switcher. Use this for any page that fetches account-scoped data
 * so role-based scoping is applied consistently (see docs/account_model.md).
 *
 * - **Manager:** hard-scoped to one of their assigned accounts — never sees
 *   consolidated/all-account data, regardless of the switcher state. A
 *   Manager CAN be scoped to 'main' (Account Access without Subaccounts
 *   enabled — navigation spec §5) — that still means "only the Main
 *   Account's own data", never the Admin's "every account" consolidated
 *   view, so this is handled before, not inside, the Admin branch below.
 * - **Admin on Main Account (no subaccount selected):** `undefined` (consolidated).
 * - **Admin viewing a specific subaccount:** that subaccount's id.
 *
 * Returns `undefined` to mean consolidated / all-account scope.
 */
export function useScopedAccountId(): string | undefined {
  const { user } = useAuth();
  const { subAccountsEnabled, getCurrentAccountId, isMainAccountView } = useSubAccounts();

  // A Basic account is a standalone account outside the Business+
  // Main/Subaccount hierarchy — it must always resolve to its own account id,
  // never `undefined` (consolidated = "every Business+ account"), regardless
  // of the (unrelated, global) subaccounts-enabled flag's state.
  if (user?.accountSegment === 'basic') return user.accountId;

  // A Manager is scoped to one of their assigned accounts (possibly more
  // than one — navigation spec §6) and switches among them via
  // `SubAccountContext.currentAccount`, the same mechanism an Owner uses —
  // see that context's `managerAssignedAccountIds`/correction effect, which
  // keeps `currentAccount` valid for a Manager (always one of their actual
  // assignments). Falls back to their login-time account id only if that
  // context hasn't resolved yet. Deliberately always returns a real id here
  // (never falls through to the Admin branch's `undefined`/consolidated
  // return), even when that id happens to be 'main'.
  if (user?.role === 'manager' && user.accountId) {
    return getCurrentAccountId() || user.accountId;
  }

  // Admin: consolidated on the Main Account view, scoped when drilled into a
  // specific subaccount via the switcher.
  if (!subAccountsEnabled || isMainAccountView()) return undefined;
  return getCurrentAccountId() ?? undefined;
}
