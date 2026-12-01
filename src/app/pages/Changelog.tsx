import { useMemo, useState, type ReactNode } from 'react';
import {
  IconSparkles,
  IconSettings2,
  IconTarget,
  IconApps,
  IconUsers,
  IconUserCog,
  IconWallet,
  IconBolt,
  IconPackage,
  IconLayoutDashboard,
  IconDeviceMobile,
  IconCheck,
  IconX,
  IconPencil,
  IconInfoCircle,
} from '@tabler/icons-react';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent } from '../components/ui/Card';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { cn } from '../lib/utils';

/**
 * Temporary internal reference page (`/changelog`). Not linked from any nav
 * menu — direct-URL access only, per the request that created it.
 */

// All tabler icon components share this prop shape — anchor the type to one
// of them instead of hand-rolling a narrower, incompatible subset.
type IconType = typeof IconApps;
type AccountTag = 'all' | 'basic' | 'business';

interface Bullet {
  label?: string;
  text: string;
}

interface ChangelogEntry {
  title: string;
  tagline: string;
  icon: IconType;
  iconColorClass: string;
  category: { label: string; icon: IconType };
  accounts: AccountTag[];
  /** Gets the wider, visually richer treatment (3-col text + a visual panel). */
  major?: boolean;
  whatChanged: Bullet[];
  howItWorks: Bullet[];
  why: string;
  visual?: ReactNode;
  /** Called out explicitly when behavior differs by account type or device. */
  accountNote?: string;
}

interface ChangelogGroup {
  period: string;
  entries: ChangelogEntry[];
}

const ACCOUNT_LABEL: Record<AccountTag, string> = {
  all: 'All Accounts',
  basic: 'Basic',
  business: 'Business+',
};

const ACCOUNT_BADGE_VARIANT: Record<AccountTag, 'info' | 'secondary' | 'outline'> = {
  all: 'info',
  basic: 'secondary',
  business: 'outline',
};

// ---------------------------------------------------------------------------
// Small visual previews. These illustrate the real, implemented behavior
// (same status colors/icons/role rules as the actual components) — not a
// literal embed of the live feature, which needs real app state to render.
// ---------------------------------------------------------------------------

function PermissionMark({ ok }: { ok: boolean }) {
  return ok ? (
    <IconCheck className="mx-auto h-4 w-4 text-green-600" aria-hidden />
  ) : (
    <IconX className="mx-auto h-4 w-4 text-gray-300" aria-hidden />
  );
}

function PermissionComparisonVisual() {
  const rows: { label: string; owner: boolean; manager: boolean }[] = [
    { label: 'Book shipments', owner: true, manager: true },
    { label: 'Manage transactions', owner: true, manager: true },
    { label: 'Update own profile', owner: true, manager: true },
    { label: 'View earnings & payouts', owner: true, manager: false },
    { label: 'Manage account settings', owner: true, manager: false },
    { label: 'Invite teammates', owner: true, manager: false },
  ];
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Role permissions</p>
      <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-2">
        <span />
        <span className="text-center text-[11px] font-semibold text-gray-600">Owner</span>
        <span className="text-center text-[11px] font-semibold text-gray-600">Manager</span>
        {rows.flatMap((r, i) => [
          <span key={`l-${i}`} className="text-xs text-gray-700">
            {r.label}
          </span>,
          <PermissionMark key={`o-${i}`} ok={r.owner} />,
          <PermissionMark key={`m-${i}`} ok={r.manager} />,
        ])}
      </div>
    </div>
  );
}

const SDD_MODES = [
  { key: 'lead', label: 'Lead', description: 'A short sign-up form to express interest and get started — mirrors GGX’s real published form.' },
  { key: 'single', label: 'Single', description: 'Book one same-day delivery right now; pickup times respect today’s cutoff.' },
  { key: 'bulk', label: 'Bulk', description: 'Jumps straight to Bulk Upload with Same-Day already selected.' },
] as const;

function SddModeSwitcherVisual() {
  const [mode, setMode] = useState<(typeof SDD_MODES)[number]['key']>('lead');
  const active = SDD_MODES.find((m) => m.key === mode)!;
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Try the switcher</p>
      <div className="flex rounded-lg bg-white p-1 ring-1 ring-gray-200">
        {SDD_MODES.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setMode(m.key)}
            className={cn(
              'flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
              mode === m.key ? 'bg-amber-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-gray-600">{active.description}</p>
    </div>
  );
}

type AccordionTone = 'completed' | 'current' | 'pending';

function AccordionStatusRow({ tone, label }: { tone: AccordionTone; label: string }) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg border px-3 py-2',
        tone === 'completed' && 'border-green-200 bg-green-50',
        tone === 'current' && 'border-blue-200 bg-blue-50',
        tone === 'pending' && 'border-gray-200 bg-white'
      )}
    >
      {tone === 'completed' && (
        <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-green-500 text-white">
          <IconCheck className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      )}
      {tone === 'current' && (
        <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-semibold text-white">
          2
        </span>
      )}
      {tone === 'pending' && (
        <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-gray-300 text-[11px] font-semibold text-gray-400">
          3
        </span>
      )}
      <span className="flex-1 truncate text-xs font-medium text-gray-800">{label}</span>
      {tone === 'completed' && <IconPencil className="h-3.5 w-3.5 flex-shrink-0 text-gray-500" aria-hidden />}
    </div>
  );
}

function AccordionStatusVisual() {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Mobile booking flow</p>
      <div className="space-y-2">
        <AccordionStatusRow tone="completed" label="Pickup & Delivery Details" />
        <AccordionStatusRow tone="current" label="Item Details" />
        <AccordionStatusRow tone="pending" label="Review & Payment" />
      </div>
    </div>
  );
}

function ShortcutReorderVisual() {
  const generic = ['Book a Delivery', 'Bulk Upload', 'Address Book', 'Support'];
  const personalized = ['Storefront', 'Book a Delivery', 'Same Day Delivery', 'Bulk Upload'];
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Shortcuts reorder to fit you</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="mb-1.5 text-[10px] font-medium text-gray-400">Before personalizing</p>
          <ul className="space-y-1">
            {generic.map((g) => (
              <li key={g} className="truncate rounded-md bg-white px-2 py-1 text-[11px] text-gray-500 ring-1 ring-gray-200">
                {g}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-1.5 text-[10px] font-medium text-amber-600">After a quick quiz</p>
          <ul className="space-y-1">
            {personalized.map((g) => (
              <li key={g} className="truncate rounded-md bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                {g}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function AccountTypeVisual() {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Two tailored shells</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-white p-2.5 ring-1 ring-gray-200">
          <p className="mb-2 text-[11px] font-semibold text-rose-600">Basic</p>
          <ul className="space-y-1.5 text-[11px] text-gray-600">
            <li className="flex items-center gap-1.5">
              <IconDeviceMobile className="h-3 w-3 flex-shrink-0" aria-hidden />
              Home
            </li>
            <li className="flex items-center gap-1.5">
              <IconPackage className="h-3 w-3 flex-shrink-0" aria-hidden />
              Deliver
            </li>
            <li className="flex items-center gap-1.5">
              <IconWallet className="h-3 w-3 flex-shrink-0" aria-hidden />
              Orders
            </li>
            <li className="flex items-center gap-1.5">
              <IconUserCog className="h-3 w-3 flex-shrink-0" aria-hidden />
              Account
            </li>
          </ul>
        </div>
        <div className="rounded-lg bg-white p-2.5 ring-1 ring-gray-200">
          <p className="mb-2 text-[11px] font-semibold text-gray-700">Business+</p>
          <ul className="space-y-1.5 text-[11px] text-gray-600">
            <li className="flex items-center gap-1.5">
              <IconLayoutDashboard className="h-3 w-3 flex-shrink-0" aria-hidden />
              Dashboard
            </li>
            <li className="flex items-center gap-1.5">
              <IconWallet className="h-3 w-3 flex-shrink-0" aria-hidden />
              Transactions
            </li>
            <li className="flex items-center gap-1.5">
              <IconUsers className="h-3 w-3 flex-shrink-0" aria-hidden />
              Subaccounts
            </li>
            <li className="flex items-center gap-1.5">
              <IconSettings2 className="h-3 w-3 flex-shrink-0" aria-hidden />
              Analytics
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Content. Most recent period first. Each entry summarizes a meaningful,
// already-shipped change for a non-technical stakeholder.
// ---------------------------------------------------------------------------

const CHANGELOG: ChangelogGroup[] = [
  {
    period: 'December 2, 2026',
    entries: [
      {
        title: '"Own Packaging" option added to booking',
        tagline: 'Already have your own box or mailer? Skip the preset sizes and price it by its real dimensions.',
        icon: IconPackage,
        iconColorClass: 'bg-teal-100 text-teal-600',
        category: { label: 'Booking', icon: IconPackage },
        accounts: ['basic'],
        whatChanged: [
          { text: 'Added "Own Packaging" to the booking flow’s packaging-size picker, alongside Small, Medium, Large, Box, and Oversized.' },
          { text: 'Selecting it reveals Length/Width/Height/Weight fields and calculates the shipping fee from those real dimensions.' },
        ],
        howItWorks: [
          { text: 'Own Packaging sits first in the same scrollable row as the preset sizes; Small Pouch stays the default for new bookings.' },
          { label: 'Pricing', text: 'the same dimensional-weight formula already used for Business+’s bulk "Custom" parcel size — the higher of actual weight or volumetric weight (L × W × H ÷ 5000), at ₱35/kg.' },
          { text: 'Confirm stays disabled until all four fields hold valid numbers.' },
          { text: 'On desktop the four fields share one row; on mobile, Length/Width/Height sit in a row with Weight below.' },
        ],
        why: 'Some sellers already have their own box or mailer and don’t need — or want to pay for — a GGX pouch. This prices exactly what they’re shipping in, instead of forcing a guess at the closest preset size.',
        accountNote: 'Lives today in Basic’s single-booking flow only — Business+ doesn’t have an equivalent single-item booking screen yet. Its bulk spreadsheet booking already offers a similar "Custom" parcel size with the same pricing formula.',
      },
    ],
  },
  {
    period: 'November 30, 2026',
    entries: [
      {
        title: '"More Features" replaces "Account Add-ons"',
        tagline: 'A renamed, reorganized home for every add-on — now including Same Day Delivery and Integrations.',
        icon: IconApps,
        iconColorClass: 'bg-sky-100 text-sky-600',
        category: { label: 'Add-ons', icon: IconApps },
        accounts: ['all'],
        whatChanged: [
          { text: 'Renamed the Account Add-ons page to "More Features," with a clearer layout.' },
          { text: 'Added two new sections: Same Day Delivery and Integrations.' },
          { text: 'Removed the standalone "Integrations" sidebar group — both destinations now live inside More Features.' },
        ],
        howItWorks: [
          { text: 'Sections run in this order: Account & Scale, Delivery Services, Commerce, Integrations, Advanced (Basic only sees the sections that apply to it).' },
          { text: 'Same Day Delivery now sits in Delivery Services, right next to On-Demand Delivery.' },
          { text: 'API Integration and Shopify show a live connection status with a button straight into that tool, and always appear here regardless of the page’s Active/Available/Locked filter.' },
        ],
        why: 'Bringing every discoverable add-on into one page — including the ones that used to live in their own sidebar section — makes it easier to see everything available to your account in a single pass, instead of hunting across several menus.',
        accountNote: 'Same Day Delivery shows your real enrollment status for Basic accounts, but reads "Coming soon" for Business+, since no enrollment flow exists there yet.',
      },
      {
        title: 'Account Access for team collaboration',
        tagline: 'Owners can invite teammates to help run the account, with scoped Manager permissions.',
        icon: IconUsers,
        iconColorClass: 'bg-indigo-100 text-indigo-600',
        category: { label: 'Account & Access', icon: IconUsers },
        accounts: ['all'],
        major: true,
        whatChanged: [
          { label: 'Account Access', text: 'Owners can now invite teammates by email and grant Manager-level access to specific accounts — separate from Subaccounts.' },
          { label: 'Decoupled from Subaccounts', text: 'Account Access is about managing who can act on an account; Subaccounts is about adding entirely new accounts under the main account. The two are independent, and neither is required for the other.' },
          { label: 'Booking attribution', text: 'Transactions now show who booked each shipment, plus a new Activity Log for claims and cancellations.' },
          { label: 'Notifications', text: 'Each teammate’s read/unread status is now their own, with an independent account filter.' },
        ],
        howItWorks: [
          { text: 'Invite by email; if Subaccounts is enabled, the Owner also picks exactly which account(s) a teammate can access.' },
          { text: 'Invited teammates set up their login through a secure link rather than waiting on an email delivery; pending or expired invites can be resent, canceled, or copied again.' },
          { text: 'A Manager assigned to several accounts gets the same account switcher an Owner uses, scoped only to what they were actually assigned.' },
          { text: 'Owner-only gating now applies everywhere — including, for the first time, on Basic accounts (Earnings, Payout Settings, Rewards, Vouchers, Referrals, Sulit Bundles).' },
        ],
        why: 'Together, these changes turn a GGX account from one login into something a real team can safely share — each person sees their own notifications, only the access they were given, and leaves a visible trail of who did what.',
        visual: <PermissionComparisonVisual />,
      },
      {
        title: 'New Account Settings page and a consistent account menu',
        tagline: 'Personal profile, security, and preferences now have their own home, with one menu shape everywhere.',
        icon: IconUserCog,
        iconColorClass: 'bg-violet-100 text-violet-600',
        category: { label: 'Navigation', icon: IconUserCog },
        accounts: ['all'],
        whatChanged: [
          { text: 'Profile, security, and preferences moved out of the general Settings page into a new Account Settings page.' },
          { text: 'The account menu (click your avatar) now has the same structure everywhere.' },
        ],
        howItWorks: [
          { text: 'Account Settings is organized into three tabs — My Profile, Security, and Preferences.' },
          { text: 'The general Settings page now holds only business/operational settings, with a pointer card for anyone still looking for the old cards there.' },
          { text: 'The desktop menu now reads: profile header → Account (Profile/Security/Preferences) → Help & Information (Help Center, Terms, Privacy) → Log Out.' },
        ],
        why: 'Separating "my personal account" from "this business’s settings," and giving every account type the same predictable menu, means you no longer have to remember which page a setting lives on.',
        accountNote: 'Basic’s mobile Account drawer was also reorganized: most section headers were dropped in favor of one "Account Settings" row plus two simpler groups — only "Rewards & Savings" keeps its own heading.',
      },
    ],
  },
  {
    period: 'November 28, 2026',
    entries: [
      {
        title: 'Transactions, Earnings & Payout Settings arrive for Basic accounts',
        tagline: 'Basic sellers can finally see their own money move — bookings, earnings, and payouts, in one place.',
        icon: IconWallet,
        iconColorClass: 'bg-emerald-100 text-emerald-600',
        category: { label: 'Payments', icon: IconWallet },
        accounts: ['basic'],
        whatChanged: [
          { text: 'Basic sellers can now view transaction history, earnings, and manage payout bank accounts — these pages previously showed an empty list or a "coming soon" placeholder.' },
        ],
        howItWorks: [
          { text: 'Transactions and Transaction Details show real activity across every delivery status, COD and prepaid, Standard and Same-Day.' },
          { text: 'Earnings shows summary totals and a settlement history as money moves from pending to scheduled to deposited.' },
          { text: 'Payout Settings lets a seller add, edit, remove, and set a primary payout bank account, confirmed with a one-time code — the same trusted pattern Business+ already used.' },
        ],
        why: 'Brings Basic account holders the same visibility into their own money that Business+ accounts already had, using patterns sellers may already be familiar with.',
      },
    ],
  },
  {
    period: 'November 24–27, 2026',
    entries: [
      {
        title: 'Same Day Delivery, reimagined',
        tagline: 'One page, three ways in: register interest, book instantly, or go straight to bulk.',
        icon: IconBolt,
        iconColorClass: 'bg-amber-100 text-amber-600',
        category: { label: 'Delivery', icon: IconBolt },
        accounts: ['basic'],
        major: true,
        whatChanged: [
          { text: 'Replaced the single "apply and wait" page with three distinct ways to get a same-day shipment moving: Lead, Single, and Bulk.' },
        ],
        howItWorks: [
          { label: 'Lead', text: 'a short official sign-up form matching GGX’s real published form, pre-filling what’s already known and leaving the rest blank rather than guessing.' },
          { label: 'Single', text: 'book one same-day delivery right now — pickup times and delivery estimates respect the same-day cutoff, and an out-of-area address blocks confirming with a clear reason instead of silently switching to Standard.' },
          { label: 'Bulk', text: 'jumps straight to Bulk Upload with Same-Day pre-selected.' },
          { text: 'Whichever mode you’re on only sticks while you’re inside the Same Day Delivery experience — leaving it always resets to Lead.' },
        ],
        why: 'Different sellers reach Same Day Delivery at different stages — some just want to register interest, some want to book immediately, some are already bulk uploading — so one page now meets each of them where they are.',
        visual: <SddModeSwitcherVisual />,
      },
      {
        title: 'A new step-by-step Accordion booking option',
        tagline: 'Color-coded sections and status icons give clearer feedback as you move through a booking.',
        icon: IconPackage,
        iconColorClass: 'bg-blue-100 text-blue-600',
        category: { label: 'Booking', icon: IconPackage },
        accounts: ['basic'],
        major: true,
        whatChanged: [
          { text: 'Mobile booking now offers a second way to move through the form: one expandable Accordion, alongside the existing step wizard.' },
          { text: 'Added color-coded sections and status icons for clearer progress feedback.' },
        ],
        howItWorks: [
          { label: 'Grey, outlined', text: 'a section you haven’t started yet.' },
          { label: 'Solid blue', text: 'the section you’re currently working on.' },
          { label: 'Solid green with a checkmark', text: 'a section you’ve completed.' },
          { text: 'A pencil icon (instead of an arrow) on a collapsed, completed section signals it can still be reopened and edited.' },
          { text: 'Sections open in order — no jumping ahead to Review & Payment before the earlier steps are filled in.' },
          { text: 'Review & Payment never turns green on its own — it only reflects as complete once the booking is actually confirmed.' },
        ],
        why: 'These signifiers help a seller instantly recognize what’s done, what needs attention right now, and when they’re clear to move on — some find one guided, color-coded scroll easier to follow on a phone than swiping between separate wizard screens.',
        accountNote: 'This color-coded treatment is mobile-only — desktop keeps the existing wizard’s plain white cards, since it read better there with one section naturally in view at a time.',
        visual: <AccordionStatusVisual />,
      },
    ],
  },
  {
    period: 'November 16–18, 2026',
    entries: [
      {
        title: 'Basic Account home, redesigned',
        tagline: 'A short profile quiz now reorders your shortcuts to match how you actually use GGX.',
        icon: IconLayoutDashboard,
        iconColorClass: 'bg-orange-100 text-orange-600',
        category: { label: 'Dashboard', icon: IconLayoutDashboard },
        accounts: ['basic'],
        major: true,
        whatChanged: [
          { text: 'Reorganized the Basic dashboard home on both mobile and desktop, across several rounds of refinement.' },
          { text: 'Added a short "Personalize your GGX experience" flow that reorders shortcuts to match a seller’s needs.' },
        ],
        howItWorks: [
          { text: 'The flow asks what you mainly use GGX for, where you sell, roughly how many orders a day, and what delivery you need — it only reorders, never hides: "View all services" always shows everything.' },
          { text: 'Mobile now flows: welcome → alerts → compact promo carousel → primary shortcuts → the personalize prompt → secondary shortcuts → activity → announcements.' },
          { text: 'Desktop uses a two-column layout: main actions, shortcuts, and activity on the left; personalize/promotions/alerts/announcements in a right-hand rail.' },
        ],
        why: 'Replaces a generic, one-size-fits-all dashboard with one that puts the services a particular seller is most likely to use front and center, while "View all" keeps everything else within easy reach.',
        visual: <ShortcutReorderVisual />,
      },
    ],
  },
  {
    period: 'November 14–16, 2026',
    entries: [
      {
        title: 'Introducing the GGX Basic Account',
        tagline: 'A lighter, self-serve account type for individual sellers, with its own shell and booking flow.',
        icon: IconDeviceMobile,
        iconColorClass: 'bg-rose-100 text-rose-600',
        category: { label: 'New Account Type', icon: IconDeviceMobile },
        accounts: ['basic'],
        major: true,
        whatChanged: [
          { label: 'New account type', text: 'added a self-serve "Basic" account for individual sellers and small businesses, distinct from the bulk/operations-focused Business+ experience.' },
          { label: 'Booking flow', text: 'delivered the end-to-end single-delivery booking flow with a redesigned confirmation screen.' },
        ],
        howItWorks: [
          { text: 'Basic gets its own dashboard shell — sidebar on desktop, bottom nav + Account menu on mobile — reusing shared pages (Transactions, Bulk Upload, Support, Address Book, More Features, Notifications, Settings) wherever that makes sense.' },
          { text: 'Business+-only features aren’t reachable from a Basic account even by direct link, and the same protection works in reverse.' },
          { text: 'Pickup and recipient addresses appear together on one card with a route indicator (pickup pin, recipient pin, connecting line); selected options show a clear check badge.' },
          { text: 'Booking Confirmation shows a sample tracking number (clearly marked as a demo), a booking summary, and a plain note on how the shipping fee is being paid — with any COD cash the recipient still owes called out separately, so the two are never confused.' },
        ],
        why: 'Individual and small-business sellers get an entry point built around their scale — a lighter shell and a booking flow that’s clear about what was booked and what’s owed — instead of the bulk-operations dashboard built for larger, multi-account businesses.',
        visual: <AccountTypeVisual />,
      },
    ],
  },
];

type FilterKey = 'changes' | 'all' | 'basic' | 'business';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'changes', label: 'All Changes' },
  { key: 'all', label: 'All Accounts' },
  { key: 'basic', label: 'Basic' },
  { key: 'business', label: 'Business+' },
];

function entryMatchesFilter(entry: ChangelogEntry, filter: FilterKey): boolean {
  if (filter === 'changes') return true;
  if (filter === 'all') return entry.accounts.includes('all');
  // Basic / Business+ filters surface anything relevant to that account type,
  // including changes that shipped for all accounts.
  return entry.accounts.includes('all') || entry.accounts.includes(filter);
}

function ColumnHeader({ icon: Icon, label, colorClass }: { icon: IconType; label: string; colorClass: string }) {
  return (
    <div className="mb-2 flex items-center gap-1.5">
      <Icon className={cn('h-3.5 w-3.5', colorClass)} aria-hidden />
      <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{label}</span>
    </div>
  );
}

function BulletList({ items }: { items: Bullet[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((b, i) => (
        <li key={i} className="flex gap-2 text-sm leading-relaxed text-gray-700">
          <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-gray-400" aria-hidden />
          <span>
            {b.label && <strong className="font-semibold text-gray-900">{b.label}: </strong>}
            {b.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

function AccountDifferenceNote({ text }: { text: string }) {
  return (
    <div className="mt-5 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
      <IconInfoCircle className="h-4 w-4 flex-shrink-0 text-amber-600" aria-hidden />
      <p className="text-xs leading-relaxed text-amber-900">{text}</p>
    </div>
  );
}

function EntryCard({ entry }: { entry: ChangelogEntry }) {
  const Icon = entry.icon;
  const CategoryIcon = entry.category.icon;

  return (
    <Card className={cn(entry.major && 'ring-1 ring-primary/20')}>
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className={cn('flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl', entry.iconColorClass)}>
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-semibold leading-snug text-gray-900">{entry.title}</h3>
              <p className="mt-0.5 text-sm text-gray-500">{entry.tagline}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {entry.major && (
              <Badge variant="info" className="bg-primary/10 text-primary">
                Major Update
              </Badge>
            )}
            {entry.accounts.map((tag) => (
              <Badge key={tag} variant={ACCOUNT_BADGE_VARIANT[tag]}>
                {ACCOUNT_LABEL[tag]}
              </Badge>
            ))}
            <Badge variant="outline" className="gap-1">
              <CategoryIcon className="h-3 w-3" aria-hidden />
              {entry.category.label}
            </Badge>
          </div>
        </div>

        <div className={cn('mt-5', entry.visual && 'flex flex-col gap-5 lg:flex-row lg:items-start')}>
          <div className={cn('grid grid-cols-1 gap-5 sm:grid-cols-3', entry.visual && 'lg:min-w-0 lg:flex-1')}>
            <div>
              <ColumnHeader icon={IconSparkles} label="What changed" colorClass="text-blue-500" />
              <BulletList items={entry.whatChanged} />
            </div>
            <div>
              <ColumnHeader icon={IconSettings2} label="How it works" colorClass="text-violet-500" />
              <BulletList items={entry.howItWorks} />
            </div>
            <div>
              <ColumnHeader icon={IconTarget} label="Why we changed it" colorClass="text-emerald-500" />
              <p className="text-sm leading-relaxed text-gray-700">{entry.why}</p>
            </div>
          </div>
          {entry.visual && <div className="w-full flex-shrink-0 lg:w-[260px]">{entry.visual}</div>}
        </div>

        {entry.accountNote && <AccountDifferenceNote text={entry.accountNote} />}
      </CardContent>
    </Card>
  );
}

export function Changelog(): ReactNode {
  const [filter, setFilter] = useState<FilterKey>('changes');

  const groups = useMemo(() => {
    return CHANGELOG
      .map((group) => ({
        ...group,
        entries: group.entries.filter((entry) => entryMatchesFilter(entry, filter)),
      }))
      .filter((group) => group.entries.length > 0);
  }, [filter]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="mb-4 flex items-center gap-2">
            <span className="text-lg font-extrabold tracking-tight text-gray-900">GGX</span>
            <Badge variant="info" className="gap-1.5">
              <IconSparkles className="h-3 w-3" aria-hidden />
              Internal reference
            </Badge>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">What&apos;s new in GGX</h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            A running summary of recent feature and UX changes, with highlights on what changed, how it
            works, and why we made the update.
          </p>
        </div>

        <Tabs value={filter} onValueChange={(value) => setFilter(value as FilterKey)} className="mb-8">
          <TabsList>
            {FILTERS.map((f) => (
              <TabsTrigger key={f.key} value={f.key}>
                {f.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {groups.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-gray-500">
              No changes match this filter yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-10">
            {groups.map((group) => (
              <section key={group.period}>
                <h2 className="mb-4 border-b border-gray-200 pb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
                  {group.period}
                </h2>
                <div className="space-y-5">
                  {group.entries.map((entry) => (
                    <EntryCard key={entry.title} entry={entry} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
