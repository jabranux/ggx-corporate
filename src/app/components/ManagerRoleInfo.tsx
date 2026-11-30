import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { IconCheck, IconLock, IconExternalLink } from '@tabler/icons-react';
import { Popover } from './ui/Popover';
import { Separator } from './ui/Separator';
import type { AccountSegment } from '../services/accountAccessService';

/**
 * Single source of truth for what the Manager role can/cannot do — mirrors
 * the actual enforcement points (`hooks/useOwner.ts` + `AdminRoute`/
 * `BusinessPlusOnlyRoute` on `earnings`/`payment-settings`/`basic-earnings`/
 * `payout-settings`/`account-access`/`subaccounts*`), not an independent
 * description of intended behavior. If enforcement changes, update both.
 */
export const MANAGER_CAN_DO = [
  'Create and manage bookings',
  'View and track shipments',
  'Receive transactional notifications',
  'Manage their own profile',
] as const;

export const MANAGER_CANNOT_DO = [
  'Access earnings and payout information',
  'Change payout settings',
  'Modify account settings',
  'Invite or remove managers',
] as const;

export const MANAGER_ROLE_LEAD =
  'Managers help you handle day-to-day deliveries without giving them control over your account or finances.';

export const MANAGER_ACCOUNTABILITY_NOTE =
  'Actions performed by managers are recorded for accountability. You remain in control of your account and can revoke access at any time.';

type SubaccountsLinkTarget =
  | { kind: 'enabled'; href: string }
  | { kind: 'not_enabled'; href: string }
  | { kind: 'not_eligible' };

/**
 * Where "Learn more about Subaccounts" should go, derived from the same
 * signals that already gate the real Subaccounts routes
 * (`BusinessPlusOnlyRoute` + the account's `subAccountsEnabled` flag) —
 * never a separate, invented eligibility rule.
 */
function getSubaccountsLinkTarget(segment: AccountSegment, subAccountsEnabled: boolean): SubaccountsLinkTarget {
  if (segment === 'basic') return { kind: 'not_eligible' };
  return subAccountsEnabled
    ? { kind: 'enabled', href: '/dashboard/subaccounts' }
    : { kind: 'not_enabled', href: '/dashboard/subaccounts/enable' };
}

/**
 * "Learn more about Subaccounts ↗" — a real link to the Subaccounts
 * management or activation page when the feature exists for this account,
 * or an inline eligibility note when it doesn't (Basic has no Subaccounts
 * tier feature at all today — see `BusinessPlusOnlyRoute` — so there is no
 * real "upgrade" page to send a Basic account to; flagging that gap here
 * rather than inventing one).
 */
export function SubaccountsLearnMoreLink({
  segment,
  subAccountsEnabled,
}: {
  segment: AccountSegment;
  subAccountsEnabled: boolean;
}) {
  const target = getSubaccountsLinkTarget(segment, subAccountsEnabled);

  if (target.kind === 'not_eligible') {
    return (
      <Popover
        label={
          <span className="inline-flex items-center gap-0.5 text-xs font-medium text-blue-600 hover:text-blue-700">
            Learn more about Subaccounts
            <IconExternalLink className="w-3 h-3" />
          </span>
        }
        className="max-w-xs"
      >
        <p className="text-xs text-gray-600 leading-relaxed p-1.5">
          Subaccounts lets a business organize multiple brands or branches under one consolidated account. It's a
          GGX Business+ feature and isn't available on Basic accounts.
        </p>
      </Popover>
    );
  }

  return (
    <Link
      to={target.href}
      className="inline-flex items-center gap-0.5 text-xs font-medium text-blue-600 hover:text-blue-700"
    >
      Learn more about Subaccounts
      <IconExternalLink className="w-3 h-3" />
    </Link>
  );
}

function PermissionRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="flex-shrink-0 mt-0.5">{icon}</span>
      <span className="text-sm text-gray-700 leading-snug">{children}</span>
    </li>
  );
}

/** Two-column (stacks on mobile) can/cannot list — the one place this copy lives. */
export function ManagerPermissionsColumns({
  segment,
  subAccountsEnabled,
}: {
  segment: AccountSegment;
  subAccountsEnabled: boolean;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">What managers can do</p>
        <ul className="space-y-2.5">
          {MANAGER_CAN_DO.map((item) => (
            <PermissionRow key={item} icon={<IconCheck className="w-4 h-4 text-emerald-500" />}>
              {item}
            </PermissionRow>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">What managers cannot do</p>
        <ul className="space-y-2.5">
          {MANAGER_CANNOT_DO.map((item) => (
            <PermissionRow key={item} icon={<IconLock className="w-4 h-4 text-gray-400" />}>
              {item}
            </PermissionRow>
          ))}
          <PermissionRow icon={<IconLock className="w-4 h-4 text-gray-400" />}>
            Create or manage subaccounts.{' '}
            <SubaccountsLearnMoreLink segment={segment} subAccountsEnabled={subAccountsEnabled} />
          </PermissionRow>
        </ul>
      </div>
    </div>
  );
}

/** Full reusable body — lead line, the two columns, divider, accountability note.
 * Used identically in the page's "About the Manager role" card and the
 * badge-click overlay so the two never drift apart. */
export function ManagerRoleInfoBody({
  segment,
  subAccountsEnabled,
}: {
  segment: AccountSegment;
  subAccountsEnabled: boolean;
}) {
  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-600 leading-relaxed">{MANAGER_ROLE_LEAD}</p>
      <ManagerPermissionsColumns segment={segment} subAccountsEnabled={subAccountsEnabled} />
      <Separator />
      <p className="text-xs text-gray-500 leading-relaxed">{MANAGER_ACCOUNTABILITY_NOTE}</p>
    </div>
  );
}
