import { useEffect, useRef, useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router';
import {
  IconX, IconMapPin, IconBuildingBank, IconTicket, IconUserPlus, IconGift,
  IconTag, IconApps, IconHelpCircle, IconMessage, IconSettings, IconLogout,
  IconChevronRight, IconChevronLeft, IconUserCircle, IconLock,
  IconAdjustmentsHorizontal, IconFileText, IconShieldLock,
} from '@tabler/icons-react';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { cn } from '../../lib/utils';

interface DrawerLink {
  name: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
}

interface BasicAccountDrawerProps {
  open: boolean;
  onClose: () => void;
  displayName: string;
  displayEmail: string;
  /** Additional activated add-on features (e.g. Inventory, Storefront) shown alongside Account Add-ons. */
  moreServices: DrawerLink[];
  onLogout: () => void;
  /** Owner vs Manager (navigation spec §3) — gates Payout Settings, Rewards &
   * Savings, and Account Access, none of which are in the Manager allow-list. */
  isOwner: boolean;
}

const OWNER_ONLY_ACCOUNT_LINKS: DrawerLink[] = [
  { name: 'Account Access', href: '/dashboard/account-access', icon: IconUserPlus },
];

const ACCOUNT_LINKS: DrawerLink[] = [
  { name: 'Address Book', href: '/dashboard/address-book', icon: IconMapPin },
  { name: 'Account Add-ons', href: '/dashboard/account-add-ons', icon: IconApps },
];

const OWNER_ONLY_FINANCE_LINKS: DrawerLink[] = [
  { name: 'Payout Settings', href: '/dashboard/payout-settings', icon: IconBuildingBank },
];

const REWARDS_GRID: DrawerLink[] = [
  { name: 'Vouchers', href: '/dashboard/vouchers', icon: IconTicket },
  { name: 'Referrals', href: '/dashboard/referrals', icon: IconUserPlus },
  { name: 'Rewards', href: '/dashboard/rewards', icon: IconGift },
  { name: 'Sulit Bundles', href: '/dashboard/sulit-bundles', icon: IconTag },
];

const HELP_LINKS: { name: string; icon: ComponentType<{ className?: string }>; href: string; external?: boolean }[] = [
  { name: 'Support Tickets', href: '/dashboard/support-tickets', icon: IconMessage },
  { name: 'Help Center', href: 'https://help-center.gogoxpress.com/hc/en-us', icon: IconHelpCircle, external: true },
  { name: 'Terms & Conditions', href: 'https://www.gogoxpress.com/terms//conditions', icon: IconFileText, external: true },
  { name: 'Privacy Policy', href: 'https://www.gogoxpress.com/terms//privacy', icon: IconShieldLock, external: true },
];

const ACCOUNT_SETTINGS_LINKS: { name: string; tab: 'profile' | 'security' | 'preferences'; icon: ComponentType<{ className?: string }> }[] = [
  { name: 'My Profile', tab: 'profile', icon: IconUserCircle },
  { name: 'Security', tab: 'security', icon: IconLock },
  { name: 'Preferences', tab: 'preferences', icon: IconAdjustmentsHorizontal },
];

type DrawerView = 'main' | 'account-settings';

/**
 * Mobile Account drawer (navigation spec §2–3) — a dedicated pop-out side
 * panel, NOT a collapsed copy of the desktop sidebar. "Account Settings" opens
 * a secondary view within the same drawer (profile/security/preferences);
 * every other row navigates and closes the drawer directly. Deliberately
 * excludes Bulk Upload and Notifications (prior spec's own constraint):
 * Notifications stays behind the header bell, Bulk Upload stays reachable
 * from Home/the bottom nav.
 *
 * Focus-trap/Escape/focus-restore mirrors the established pattern in
 * `ReadyRowsDrawer.tsx` (added there after a Codex accessibility finding).
 */
export function BasicAccountDrawer({ open, onClose, displayName, displayEmail, moreServices, onLogout, isOwner }: BasicAccountDrawerProps) {
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<Element | null>(null);
  const [view, setView] = useState<DrawerView>('main');

  useEffect(() => {
    if (!open) return;
    // Spec §3: "Reset the drawer to its main view whenever it is reopened."
    setView('main');
    previouslyFocusedRef.current = document.activeElement;
    const t = window.setTimeout(() => closeButtonRef.current?.focus(), 0);
    return () => {
      window.clearTimeout(t);
      if (previouslyFocusedRef.current instanceof HTMLElement) previouslyFocusedRef.current.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  const initials = displayName.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  const go = (href: string) => { onClose(); navigate(href); };
  const goAccountSettings = (tab: 'profile' | 'security' | 'preferences') => {
    onClose();
    navigate(`/dashboard/account-settings?tab=${tab}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end lg:hidden" role="dialog" aria-modal="true" aria-label="Account menu">
      <div className="absolute inset-0 bg-gray-900/50" onClick={onClose} />
      <div
        ref={panelRef}
        className="relative w-full max-w-[360px] h-full bg-white shadow-xl overflow-y-auto"
      >
        {view === 'main' ? (
          <>
            <div className="flex items-center justify-between px-4 h-14 border-b border-gray-200 flex-shrink-0">
              <span className="text-sm font-semibold text-gray-900">Account</span>
              <button
                ref={closeButtonRef}
                onClick={onClose}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100 cursor-pointer transition-colors"
                aria-label="Close account menu"
              >
                <IconX className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="px-4 py-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <Avatar initials={initials} shape="circle" size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900 truncate leading-snug">{displayName}</p>
                  <p className="text-xs text-gray-400 truncate leading-snug">{displayEmail}</p>
                </div>
                <Badge variant="info">Basic Account</Badge>
              </div>
            </div>

            <div className="px-4 py-2 border-b border-gray-200">
              <button
                onClick={() => setView('account-settings')}
                className="w-full flex items-center gap-3 px-2 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <IconSettings className="w-[18px] h-[18px] text-gray-400 flex-shrink-0" />
                <span className="flex-1 text-left">Account Settings</span>
                <IconChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
              </button>
            </div>

            <div className="px-4 py-2 border-b border-gray-200 space-y-0.5">
              {(isOwner ? [...OWNER_ONLY_ACCOUNT_LINKS, ...ACCOUNT_LINKS, ...OWNER_ONLY_FINANCE_LINKS] : ACCOUNT_LINKS).map((l) => (
                <button
                  key={l.name}
                  onClick={() => go(l.href)}
                  className="w-full flex items-center gap-3 px-2 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <l.icon className="w-[18px] h-[18px] text-gray-400 flex-shrink-0" />
                  {l.name}
                </button>
              ))}
              {moreServices.map((l) => (
                <button
                  key={l.name}
                  onClick={() => go(l.href)}
                  className="w-full flex items-center gap-3 px-2 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <l.icon className="w-[18px] h-[18px] text-gray-400 flex-shrink-0" />
                  {l.name}
                </button>
              ))}
            </div>

            {/* Rewards & Savings is financial-adjacent (store credit/payouts) —
                Owner-only, same as Payout Settings (navigation spec §3). */}
            {isOwner && (
              <div className="px-4 py-4 border-b border-gray-200">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Rewards & Savings</p>
                <div className="grid grid-cols-4 gap-2">
                  {REWARDS_GRID.map((l) => (
                    <button
                      key={l.name}
                      onClick={() => go(l.href)}
                      className="flex flex-col items-center gap-1.5 py-2.5 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors min-w-0"
                    >
                      <l.icon className="w-5 h-5 text-gray-500 flex-shrink-0" />
                      <span className="text-[11px] font-medium text-gray-700 text-center leading-tight">{l.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="px-4 py-2 border-b border-gray-200 space-y-0.5">
              {HELP_LINKS.map((l) => (
                l.external ? (
                  <a
                    key={l.name}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onClose}
                    className="w-full flex items-center gap-3 px-2 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <l.icon className="w-[18px] h-[18px] text-gray-400 flex-shrink-0" />
                    {l.name}
                  </a>
                ) : (
                  <button
                    key={l.name}
                    onClick={() => go(l.href)}
                    className="w-full flex items-center gap-3 px-2 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <l.icon className="w-[18px] h-[18px] text-gray-400 flex-shrink-0" />
                    {l.name}
                  </button>
                )
              ))}
            </div>

            <div className="px-4 py-2 space-y-0.5">
              <button
                onClick={() => go('/dashboard/settings')}
                className="w-full flex items-center gap-3 px-2 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <IconSettings className="w-[18px] h-[18px] text-gray-400 flex-shrink-0" />
                Settings
              </button>
              <button
                onClick={() => { onClose(); onLogout(); }}
                className="w-full flex items-center gap-3 px-2 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
              >
                <IconLogout className="w-[18px] h-[18px] flex-shrink-0" />
                Log Out
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 px-2 h-14 border-b border-gray-200 flex-shrink-0">
              <button
                onClick={() => setView('main')}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100 cursor-pointer transition-colors"
                aria-label="Back to account menu"
              >
                <IconChevronLeft className="w-4.5 h-4.5" />
              </button>
              <span className="flex-1 text-sm font-semibold text-gray-900">Account Settings</span>
              <button
                onClick={onClose}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100 cursor-pointer transition-colors"
                aria-label="Close account menu"
              >
                <IconX className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="px-4 py-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <Avatar initials={initials} shape="circle" size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900 truncate leading-snug">{displayName}</p>
                  <p className="text-xs text-gray-400 truncate leading-snug">{displayEmail}</p>
                </div>
              </div>
            </div>

            <div className="px-4 py-2 space-y-0.5">
              {ACCOUNT_SETTINGS_LINKS.map((l) => (
                <button
                  key={l.name}
                  onClick={() => goAccountSettings(l.tab)}
                  className="w-full flex items-center gap-3 px-2 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <l.icon className="w-[18px] h-[18px] text-gray-400 flex-shrink-0" />
                  {l.name}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
