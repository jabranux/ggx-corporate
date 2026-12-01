import { useMemo, useState } from 'react';
import { IconSparkles } from '@tabler/icons-react';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent } from '../components/ui/Card';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { cn } from '../lib/utils';

/**
 * Temporary internal reference page (`/changelog`). Not linked from any nav
 * menu — direct-URL access only, per the request that created it.
 */

type AccountTag = 'all' | 'basic' | 'business';

interface ChangelogEntry {
  title: string;
  description: string;
  accounts: AccountTag[];
  note?: string;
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

// Most recent period first. Each entry is a stakeholder-facing summary of a
// meaningful, already-shipped change — grouped from the implementation
// history, not a line-by-line commit log.
const CHANGELOG: ChangelogGroup[] = [
  {
    period: 'December 1, 2026',
    entries: [
      {
        title: '"More Features" replaces "Account Add-ons"',
        description:
          'The Add-ons page has a new name and a clearer layout. Two new sections were added alongside your existing add-ons: Same Day Delivery enrollment, and Integrations (API Integration, Shopify).',
        accounts: ['all'],
        note: 'Same Day Delivery enrollment is live for Basic accounts; Business+ will see it as "Coming soon" until that experience is ready.',
      },
    ],
  },
  {
    period: 'November 30, 2026',
    entries: [
      {
        title: 'Invite teammates with Account Access',
        description:
          'Owners can now invite teammates by email and give them Manager access to specific accounts — a separate, more flexible system from Subaccounts. Managers only see and act on what they’re assigned to.',
        accounts: ['all'],
      },
      {
        title: 'See who booked each shipment',
        description:
          'Transactions now show which teammate booked each shipment, and a new Activity Log on transaction details tracks key actions like claims filed and cancellations.',
        accounts: ['all'],
      },
      {
        title: 'Notifications are now personal, per teammate',
        description:
          'Reading a notification now only marks it read for you — not for every other teammate on the account. A new filter also lets you narrow notifications down to a specific account.',
        accounts: ['all'],
      },
      {
        title: 'New Account Settings page',
        description:
          'Profile, security, and preferences now live on their own Account Settings page, separate from general business Settings, with a consistent account menu on desktop.',
        accounts: ['all'],
      },
      {
        title: 'Reorganized mobile account menu',
        description:
          'The mobile Account menu was restructured for clearer grouping — Account Settings, address book, rewards, and support links are easier to find.',
        accounts: ['basic'],
      },
    ],
  },
  {
    period: 'November 28, 2026',
    entries: [
      {
        title: 'Transactions, Earnings & Payout Settings for Basic accounts',
        description:
          'Basic sellers can now view their full transaction history, earnings summaries, and manage payout bank accounts directly — bringing these to parity with Business+.',
        accounts: ['basic'],
      },
    ],
  },
  {
    period: 'November 24–27, 2026',
    entries: [
      {
        title: 'Same Day Delivery, reimagined',
        description:
          'A refreshed Same Day Delivery experience for Basic sellers: sign up through a simple form, book a single same-day delivery instantly, or submit a same-day bulk upload — all from one place.',
        accounts: ['basic'],
      },
      {
        title: 'New step-by-step Accordion booking option',
        description:
          'Booking a delivery on mobile now offers a guided, section-by-section Accordion flow as an alternative to the existing step wizard, with clear progress as each part is completed.',
        accounts: ['basic'],
      },
    ],
  },
  {
    period: 'November 16–18, 2026',
    entries: [
      {
        title: 'Basic Account home, redesigned',
        description:
          'The Basic Account dashboard was reorganized with shortcuts personalized to your profile completion, and a refreshed layout for promotions and recent activity on both desktop and mobile.',
        accounts: ['basic'],
      },
    ],
  },
  {
    period: 'November 14–16, 2026',
    entries: [
      {
        title: 'Introducing the GGX Basic Account',
        description:
          'A new, simplified account experience launched for individual sellers, including an end-to-end single delivery booking flow — separate from the Business+ bulk operations dashboard.',
        accounts: ['basic'],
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

export function Changelog() {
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
                    <Card key={entry.title} className={cn('transition-colors')}>
                      <CardContent className="p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <h3 className="text-base font-semibold text-gray-900">{entry.title}</h3>
                          <div className="flex flex-wrap gap-1.5">
                            {entry.accounts.map((tag) => (
                              <Badge key={tag} variant={ACCOUNT_BADGE_VARIANT[tag]}>
                                {ACCOUNT_LABEL[tag]}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <p className="mt-2 text-sm text-gray-600">{entry.description}</p>
                        {entry.note && (
                          <p className="mt-2 text-xs text-gray-500">{entry.note}</p>
                        )}
                      </CardContent>
                    </Card>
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
