import { useMemo, useState, type ReactNode } from 'react';
import { IconSparkles } from '@tabler/icons-react';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent } from '../components/ui/Card';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/Tabs';

/**
 * Temporary internal reference page (`/changelog`). Not linked from any nav
 * menu — direct-URL access only, per the request that created it.
 */

type AccountTag = 'all' | 'basic' | 'business';

interface ChangelogSubsection {
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
}

interface ChangelogEntry {
  title: string;
  accounts: AccountTag[];
  /** Opening "what changed / how it works" prose, rendered before any bullets. */
  paragraphs?: string[];
  bullets?: string[];
  /** For a feature that shipped in related parts worth naming separately. */
  subsections?: ChangelogSubsection[];
  /** The UX rationale — rendered with a little visual separation at the end. */
  why?: string;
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

// Most recent period first. Each entry summarizes a meaningful, already-
// shipped change for a non-technical stakeholder — grouped by feature, not a
// line-by-line commit log.
const CHANGELOG: ChangelogGroup[] = [
  {
    period: 'December 1, 2026',
    entries: [
      {
        title: '"More Features" replaces "Account Add-ons"',
        accounts: ['all'],
        paragraphs: [
          'The page where sellers discover and activate optional add-ons has a new name, a reordered layout, and two new sections: Same Day Delivery and Integrations.',
        ],
        bullets: [
          'Sections now run in this order: Account & Scale, Delivery Services, Commerce, Integrations, Advanced (Basic sees only the sections that apply to it).',
          'Same Day Delivery now has a card in Delivery Services, next to On-Demand Delivery, instead of living only in its own separate corner of the app.',
          'A new Integrations section surfaces API Integration and Shopify as their own cards, each showing a live status ("Connected," "Needs attention," "Not connected," etc.) with a button straight into that tool — these two cards always show here regardless of the page’s Active/Available/Locked filter, since that filter is built around the add-on activation model, not connection status.',
          'The sidebar’s separate top-level "Integrations" group was removed for Business+ now that both destinations live inside More Features — one less place to look for them.',
        ],
        subsections: [
          {
            heading: 'Same Day Delivery availability differs by account type',
            paragraphs: [
              'For Basic accounts, the card reflects your real enrollment status and takes you straight to the actual Same Day Delivery sign-up/booking experience. For Business+, Same Day Delivery shows as "Coming soon" — no enrollment flow exists for Business+ yet.',
            ],
          },
        ],
        why: 'Bringing every discoverable add-on — including the ones that used to live in their own sidebar section — into one page makes it easier to see everything available to your account in a single pass, instead of hunting across several menus.',
      },
    ],
  },
  {
    period: 'November 30, 2026',
    entries: [
      {
        title: 'Multi-user accounts: Account Access, booking attribution, and personal notifications',
        accounts: ['all'],
        paragraphs: [
          'A connected set of changes makes GGX accounts genuinely usable by a team, not just a single login — who can access an account, who did what, and who has seen which notification are now all tracked per person.',
        ],
        subsections: [
          {
            heading: 'Account Access: invite teammates with scoped permissions',
            paragraphs: [
              'Owners can now invite teammates by email and grant them Manager-level access — a separate, more flexible system from Subaccounts, which is about account structure rather than who can log in.',
            ],
            bullets: [
              'Invites go out by email; if Subaccounts is enabled, the Owner also picks exactly which account(s) that teammate’s access applies to.',
              'The invited teammate opens a secure link to set up their login (or sign in, if they already have one) rather than waiting on an email delivery.',
              'Pending or expired invites can be resent, canceled, or have their link copied again at any time.',
              'A Manager assigned to more than one account now gets the same account switcher an Owner uses, scoped only to the accounts they were actually assigned — previously, a Manager’s account was fixed to whatever it was at login.',
              'Owner-only actions are now enforced consistently everywhere, including on Basic accounts for the first time: Earnings, Payout Settings, Rewards, Vouchers, Referrals, and Sulit Bundles are now Owner-only, since Basic had no multi-user concept — and so no need for this gating — until now.',
            ],
          },
          {
            heading: 'Know who booked what',
            paragraphs: [
              'Once more than one person can act on an account, it matters who did what.',
            ],
            bullets: [
              'The Transactions list now shows a "Booked by" column and filter (desktop), and gained its first mobile card view in the process.',
              'Transaction Details has a new Activity Log card — separate from the existing Tracking Timeline — recording actions like a claim being filed or a booking being canceled, each attributed to the teammate who did it.',
            ],
          },
          {
            heading: 'Notifications are now personal, per teammate',
            paragraphs: [
              'Previously, one shared "read" status meant any teammate opening a notification marked it read for everyone on the account. Each person’s read/unread state is now their own, so your teammate catching up on notifications no longer clears yours.',
            ],
            bullets: [
              'A new account filter on the Notifications page works independently of the global account switcher — an Owner who has drilled into one specific account can still see every account’s notifications from this page.',
              'Notification preferences (which types you want to receive) are now saved per person, instead of resetting.',
            ],
          },
        ],
        why: 'Together, these changes turn account access from "one login, one set of eyes" into something a real team can share safely — each person sees their own notifications, gets only the access they were given, and leaves a visible trail of who did what.',
      },
      {
        title: 'New Account Settings page and a consistent account menu',
        accounts: ['all'],
        paragraphs: [
          'Personal account settings — profile, security, and preferences — moved out of the general Settings page into their own dedicated Account Settings page, and the account menu now looks and behaves the same way everywhere.',
        ],
        bullets: [
          'Account Settings is organized into three tabs: My Profile, Security, and Preferences. The general Settings page now holds only business/operational settings (like enabling Subaccounts), with a pointer card for anyone still looking for the old profile/security cards there.',
          'The desktop account menu (click your avatar, top right) now has the same structure for every account: profile header, then Account (My Profile / Security / Preferences), then Help & Information (Help Center, Terms & Conditions, Privacy Policy), then Log Out — Basic previously only had a single generic "Settings" button here.',
        ],
        subsections: [
          {
            heading: 'Basic’s mobile Account menu was also reorganized',
            paragraphs: [
              'On Basic accounts only, the mobile Account drawer dropped most of its section headers in favor of a single "Account Settings" row (which slides to a secondary view for Profile/Security/Preferences) plus two simpler groups: one for Address Book/Payout Settings/More Features, and a help block for Support/Help Center/Terms/Privacy. Only "Rewards & Savings" keeps its own heading.',
            ],
          },
        ],
        why: 'Separating "my personal account" from "this business’s settings," and giving every account type the same predictable menu, means you no longer have to remember which page a given setting lives on.',
      },
    ],
  },
  {
    period: 'November 28, 2026',
    entries: [
      {
        title: 'Transactions, Earnings & Payout Settings arrive for Basic accounts',
        accounts: ['basic'],
        paragraphs: [
          'Basic sellers can now see their own transaction history, earnings, and manage their payout bank accounts directly in the app — these pages previously showed an empty list or a "coming soon" placeholder.',
        ],
        bullets: [
          'Transactions and Transaction Details now show real booking activity for a Basic account, across every delivery status, both COD and prepaid, Standard and Same-Day.',
          'Earnings shows summary totals and a settlement history as money moves from pending to scheduled to deposited.',
          'Payout Settings lets a Basic seller add, edit, remove, and set a primary payout bank account, confirmed with a one-time code — the same trusted pattern Business+ already used.',
        ],
        why: 'Brings Basic account holders the same visibility into their own money that Business+ accounts already had, using patterns sellers may already be familiar with rather than inventing a different experience. (Also double-checked so a Basic account’s transactions never appear mixed into Business+’s own consolidated views.)',
      },
    ],
  },
  {
    period: 'November 24–27, 2026',
    entries: [
      {
        title: 'Same Day Delivery, reimagined',
        accounts: ['basic'],
        paragraphs: [
          'The Same Day Delivery page for Basic accounts no longer offers just one "apply and wait" form — it now offers three distinct ways to get moving, depending on where you are.',
        ],
        bullets: [
          'A switcher at the top lets you choose Lead, Single, or Bulk.',
          'Lead: a short official sign-up form (matching GGX’s real published Same Day Delivery form field-for-field) to express interest and get the process started. It pre-fills what the app already knows about you — name, email, business name — and leaves a field blank rather than guessing at an answer that doesn’t clearly match.',
          'Single: book one same-day delivery right now, using the same booking flow as a regular delivery, but locked to Same-Day only. Pickup times and the delivery estimate automatically respect the same-day cutoff, and an address outside the serviceable area blocks confirming with a clear explanation, rather than silently switching your booking to Standard delivery.',
          'Bulk: skips straight to the Bulk Upload tool with Same-Day already selected, for sellers who are already uploading a batch.',
          'Whichever mode you’re on only "sticks" while you stay inside the Same Day Delivery experience — leaving it, for any reason, always brings you back to Lead the next time you return.',
        ],
        why: 'Sellers reach Same Day Delivery at very different stages — some just want to register interest, some want to book one delivery immediately, some are already running a bulk upload — so one page now meets each of them where they are, instead of funneling everyone through the same generic form.',
      },
      {
        title: 'A new step-by-step Accordion booking option',
        accounts: ['basic'],
        paragraphs: [
          'Booking a delivery on mobile now offers a second way to move through the form: a single expandable Accordion, alongside the existing step-by-step wizard. The mobile booking form uses color-coded sections and status icons to give clearer visual feedback as you progress.',
        ],
        bullets: [
          'Grey, outlined: a section you haven’t started yet (Pickup & Delivery, Item Details, or Review & Payment).',
          'Solid blue: the section you’re currently working on.',
          'Solid green with a checkmark: a section you’ve completed.',
          'A pencil icon (instead of the usual arrow) on a collapsed, completed section signals it can still be reopened and edited.',
          'Sections open in order — you can’t jump ahead to Review & Payment before Pickup & Delivery and Item Details are filled in.',
          'Review & Payment never turns green on its own while you’re filling it in: it only reflects as genuinely complete once the booking is actually confirmed, since "done" for that step means the booking went through — not just that the fields are filled.',
          'Once confirmed, the Accordion flow lands on the exact same success/confirmation screen the step wizard already used.',
        ],
        subsections: [
          {
            heading: 'Mobile only, by design',
            paragraphs: [
              'This color-coded treatment is mobile-only — desktop keeps the existing wizard’s plain white cards. An earlier version tried the same colors on desktop too and reverted it, since the color-coding reads better on a phone, where you’re naturally looking at one section at a time, than on a wider desktop layout.',
            ],
          },
        ],
        why: 'These visual signifiers help a seller quickly recognize what’s already done, what needs attention right now, and when they’re clear to move on — some sellers find one guided, color-coded scroll easier to follow on a phone than swiping between separate wizard screens, so both options are now available.',
      },
    ],
  },
  {
    period: 'November 16–18, 2026',
    entries: [
      {
        title: 'Basic Account home, redesigned',
        accounts: ['basic'],
        paragraphs: [
          'The Basic Account dashboard (the home page you land on after logging in) went through several rounds of reorganizing and personalizing, on both mobile and desktop.',
        ],
        bullets: [
          'A short profile flow — "Personalize your GGX experience" (what you mainly use GGX for, where you sell, roughly how many orders a day, what kind of delivery you need) — now reorders your shortcut tiles to surface what a seller like you is most likely to need first. It never hides anything: "View all services" always shows the complete, unfiltered list. You can skip it, and revisit it anytime from Settings; your answers and progress are remembered.',
          'On mobile, the page now flows: welcome → any critical alerts → a compact promo carousel → your primary shortcuts → the personalize prompt (if you haven’t completed it yet) → secondary shortcuts → recent activity → announcements — reordered so your main actions aren’t pushed below promotions.',
          'On desktop, a two-column layout keeps your main actions, shortcuts, and activity on the left, with the personalize prompt, promotions, alerts, and announcements in a right-hand rail; spacing and sizing were refined across several passes to look right from standard laptop screens up through very wide monitors.',
          'The activity and recent-transactions section now reflects the account’s own real recent bookings, instead of placeholder content.',
        ],
        why: 'Replaces a generic, one-size-fits-all dashboard with one that puts the services a particular seller is most likely to use front and center, while "View all" still keeps every tool within easy reach.',
      },
    ],
  },
  {
    period: 'November 14–16, 2026',
    entries: [
      {
        title: 'Introducing the GGX Basic Account',
        accounts: ['basic'],
        paragraphs: [
          'GGX Corporate gained a new, self-serve "Basic" account type — a simplified experience built for individual sellers and small businesses, distinct from the bulk, operations-focused Business+ experience.',
        ],
        subsections: [
          {
            heading: 'Its own shell and navigation',
            bullets: [
              'A new "Basic Account" option appears on the Quick Login screen.',
              'Basic gets its own dashboard shell — a dedicated sidebar on desktop, and a bottom navigation plus Account menu on mobile — separate from the Business+ layout, but reusing shared pages (Transactions, Bulk Upload, Support Tickets, Address Book, More Features, Notifications, Settings) wherever that makes sense, so improvements to those shared pages benefit both account types at once.',
              'Business+-only features (Claims, SLA Alerts, Operations Requests, Billing, Payment Settings, Subaccounts, Users & Permissions, Analytics, Reports, API Access, Shopify) aren’t reachable from a Basic account even by direct link, and the same protection works in reverse for Basic-only pages.',
            ],
          },
          {
            heading: 'A redesigned single-delivery booking flow',
            paragraphs: [
              'The step-by-step flow for booking one delivery was rebuilt with clearer visuals end to end.',
            ],
            bullets: [
              'Pickup and recipient addresses now appear together on one card with a simple route indicator — a blue pickup pin, a red recipient pin, and a connecting line — instead of two separate blocks.',
              'Selected options (rider pickup vs. drop-off, pickup date, parcel size) now show a clear check badge, rather than relying on a subtle border color change alone.',
              'The Review step leads with one clear pickup/estimated-delivery summary, followed by pickup & delivery details and item details, each with its own "Edit" link straight back to that step.',
              'Booking Confirmation was rewritten into a proper success screen: a sample tracking number (clearly labeled as a demo, with a copy button), a summary of what was booked, and a plain-language note on how the shipping fee is being paid — due at pickup, due at delivery, or already paid — with any cash the recipient still owes for the goods themselves (COD) called out separately, so the two amounts are never confused.',
              'Starting "Book another delivery" now always begins from a clean form — it no longer carries over details from whatever you booked last.',
            ],
          },
        ],
        why: 'Individual and small-business sellers get an entry point built around their scale — a lighter shell and a booking flow that’s clear about what was booked and what’s owed — instead of the bulk-operations dashboard built for larger, multi-account businesses.',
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

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2 text-sm text-gray-700">
          <span className="mt-2 h-1 w-1 flex-shrink-0 rounded-full bg-gray-400" aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function EntryCard({ entry }: { entry: ChangelogEntry }) {
  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-gray-900">{entry.title}</h3>
          <div className="flex flex-wrap gap-1.5">
            {entry.accounts.map((tag) => (
              <Badge key={tag} variant={ACCOUNT_BADGE_VARIANT[tag]}>
                {ACCOUNT_LABEL[tag]}
              </Badge>
            ))}
          </div>
        </div>

        {entry.paragraphs?.map((p, i) => (
          <p key={i} className="mt-3 text-sm leading-relaxed text-gray-700">
            {p}
          </p>
        ))}

        {entry.bullets && <Bullets items={entry.bullets} />}

        {entry.subsections?.map((sub, i) => (
          <div key={i} className="mt-4 border-t border-gray-100 pt-4">
            {sub.heading && (
              <h4 className="text-sm font-semibold text-gray-800">{sub.heading}</h4>
            )}
            {sub.paragraphs?.map((p, j) => (
              <p key={j} className="mt-2 text-sm leading-relaxed text-gray-700">
                {p}
              </p>
            ))}
            {sub.bullets && <Bullets items={sub.bullets} />}
          </div>
        ))}

        {entry.why && (
          <div className="mt-4 border-l-2 border-primary/30 pl-3">
            <p className="text-sm leading-relaxed text-gray-600">{entry.why}</p>
          </div>
        )}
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
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <IconSparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Internal reference
          </div>
          <h1 className="text-3xl font-bold text-gray-900">What&apos;s new in GGX</h1>
          <p className="mt-2 text-gray-600">
            A running summary of recent feature and UX changes across the GGX Corporate dashboard,
            organized from most to least recent.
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
                <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">
                  {group.period}
                </h2>
                <div className="space-y-4">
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
